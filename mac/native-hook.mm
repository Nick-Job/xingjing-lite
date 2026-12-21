#define NAPI_VERSION 8
#include <node_api.h>
#include <ApplicationServices/ApplicationServices.h>
#include <Carbon/Carbon.h>
#include "keymap.h"
#include <atomic>
#include <chrono>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <thread>

namespace {

std::atomic<bool> running{false};
std::atomic<bool> secureReset{false};
std::thread worker;
napi_threadsafe_function delivery=nullptr;
CFRunLoopRef captureLoop=nullptr;
CFMachPortRef eventTap=nullptr;
auto lastMove=std::chrono::steady_clock::now()-std::chrono::milliseconds(20);
struct ModifierKey{
  int64_t code;
  const char* name;
  bool down;
};
ModifierKey modifierKeys[]={
  {kVK_Shift,"ShiftLeft",false},{kVK_RightShift,"ShiftRight",false},
  {kVK_Control,"ControlLeft",false},{kVK_RightControl,"ControlRight",false},
  {kVK_Option,"AltLeft",false},{kVK_RightOption,"AltRight",false},
  {kVK_Command,"MetaLeft",false},{kVK_RightCommand,"MetaRight",false},
  {kVK_CapsLock,"CapsLock",false}
};

void deliver(napi_env env,napi_value callback,void*,void* data){
  char* message=static_cast<char*>(data);
  if(env){
    napi_value undefined,argument,result;
    napi_get_undefined(env,&undefined);
    napi_create_string_utf8(env,message,NAPI_AUTO_LENGTH,&argument);
    napi_call_function(env,undefined,callback,1,&argument,&result);
  }
  std::free(message);
}

void send(const char* message){
  if(!delivery)return;
  char* copy=static_cast<char*>(std::malloc(std::strlen(message)+1));
  if(!copy)return;
  std::strcpy(copy,message);
  if(napi_call_threadsafe_function(delivery,copy,napi_tsfn_nonblocking)!=napi_ok)std::free(copy);
}

void sendKey(const char* name,bool down){
  char message[48];
  std::snprintf(message,sizeof(message),"K,%s,%c",name,down?'1':'0');
  send(message);
}

void clearModifiers(){
  for(auto& key:modifierKeys)key.down=false;
}

// Modifier keys emit kCGEventFlagsChanged instead of key down/up. Read the
// hardware state so left/right modifiers and Caps Lock release are accurate.
void syncModifiers(){
  for(auto& key:modifierKeys){
    const bool down=CGEventSourceKeyState(kCGEventSourceStateCombinedSessionState,
      static_cast<CGKeyCode>(key.code));
    if(down==key.down)continue;
    key.down=down;
    sendKey(key.name,down);
  }
}

bool buttonEvent(CGEventType type,int& button,bool& down){
  switch(type){
    case kCGEventLeftMouseDown:button=1;down=true;return true;
    case kCGEventLeftMouseUp:button=1;down=false;return true;
    case kCGEventRightMouseDown:button=2;down=true;return true;
    case kCGEventRightMouseUp:button=2;down=false;return true;
    case kCGEventOtherMouseDown:button=3;down=true;return true;
    case kCGEventOtherMouseUp:button=3;down=false;return true;
    default:return false;
  }
}

CGEventRef receive(CGEventTapProxy,CGEventType type,CGEventRef event,void*){
  if(type==kCGEventTapDisabledByTimeout||type==kCGEventTapDisabledByUserInput){
    clearModifiers();
    if(eventTap)CGEventTapEnable(eventTap,true);
    send("R");
    return event;
  }
  if(type==kCGEventKeyDown||type==kCGEventKeyUp||type==kCGEventFlagsChanged){
    if(IsSecureEventInputEnabled()){
      clearModifiers();
      if(!secureReset.exchange(true))send("R");
      return event;
    }
    secureReset=false;
    if(type==kCGEventFlagsChanged){
      syncModifiers();
      return event;
    }
    if(type==kCGEventKeyDown&&CGEventGetIntegerValueField(event,kCGKeyboardEventAutorepeat))return event;
    const int64_t code=CGEventGetIntegerValueField(event,kCGKeyboardEventKeycode);
    const char* name=keyCodeName(code);
    if(!name)return event;
    for(auto& key:modifierKeys){
      if(key.code!=code)continue;
      if(type==kCGEventKeyDown&&!key.down){key.down=true;sendKey(name,true);}
      if(type==kCGEventKeyUp&&key.down){key.down=false;sendKey(name,false);}
      return event;
    }
    sendKey(name,type==kCGEventKeyDown);
    return event;
  }
  int button=0;bool down=false;
  if(buttonEvent(type,button,down)){
    char message[8];
    std::snprintf(message,sizeof(message),"B,%d,%d",button,down?1:0);
    send(message);
    return event;
  }
  if(type==kCGEventMouseMoved||type==kCGEventLeftMouseDragged||type==kCGEventRightMouseDragged||type==kCGEventOtherMouseDragged){
    auto now=std::chrono::steady_clock::now();
    if(now-lastMove>=std::chrono::milliseconds(8)){
      lastMove=now;
      send("M");
    }
  }
  return event;
}

void timer(CFRunLoopTimerRef,void*){
  if(IsSecureEventInputEnabled()){
    clearModifiers();
    if(!secureReset.exchange(true))send("R");
  }else{
    secureReset=false;
    syncModifiers();
  }
}

void capture(){
  if(!CGPreflightListenEventAccess()){
    send("E,2");
    running=false;
    return;
  }
  CGEventMask mask=0;
  const CGEventType types[]={
    kCGEventKeyDown,kCGEventKeyUp,kCGEventLeftMouseDown,kCGEventLeftMouseUp,
    kCGEventRightMouseDown,kCGEventRightMouseUp,kCGEventOtherMouseDown,kCGEventOtherMouseUp,
    kCGEventMouseMoved,kCGEventLeftMouseDragged,kCGEventRightMouseDragged,kCGEventOtherMouseDragged,
    kCGEventFlagsChanged
  };
  for(CGEventType type:types)mask|=CGEventMaskBit(type);
  eventTap=CGEventTapCreate(kCGHIDEventTap,kCGHeadInsertEventTap,kCGEventTapOptionListenOnly,mask,receive,nullptr);
  if(!eventTap){
    send("E,3");
    running=false;
    return;
  }
  CFMachPortRef port=eventTap;
  CFRunLoopSourceRef source=CFMachPortCreateRunLoopSource(kCFAllocatorDefault,port,0);
  if(!source){
    CFRelease(port);
    eventTap=nullptr;
    send("E,3");
    running=false;
    return;
  }
  captureLoop=CFRunLoopGetCurrent();
  CFRunLoopAddSource(captureLoop,source,kCFRunLoopCommonModes);
  clearModifiers();
  CFRunLoopTimerRef secureTimer=CFRunLoopTimerCreate(kCFAllocatorDefault,CFAbsoluteTimeGetCurrent()+0.04,0.04,0,0,timer,nullptr);
  if(secureTimer)CFRunLoopAddTimer(captureLoop,secureTimer,kCFRunLoopCommonModes);
  CGEventTapEnable(eventTap,true);
  if(!CGEventTapIsEnabled(eventTap)){
    CFRelease(source);
    CFRelease(port);
    eventTap=nullptr;
    send("E,3");
    running=false;
    return;
  }
  send("READY");
  CFRunLoopRun();
  if(secureTimer)CFRelease(secureTimer);
  CFRunLoopRemoveSource(captureLoop,source,kCFRunLoopCommonModes);
  CFRelease(source);
  CFRelease(port);
  eventTap=nullptr;
  captureLoop=nullptr;
  running=false;
}

napi_value checkPermission(napi_env env,napi_callback_info){
  napi_value value;
  napi_get_boolean(env,CGPreflightListenEventAccess(),&value);
  return value;
}

napi_value requestPermission(napi_env env,napi_callback_info){
  napi_value value;
  napi_get_boolean(env,CGRequestListenEventAccess(),&value);
  return value;
}

napi_value start(napi_env env,napi_callback_info info){
  size_t argc=1;
  napi_value argv[1];
  napi_get_cb_info(env,info,&argc,argv,nullptr,nullptr);
  napi_valuetype type;
  if(argc<1||napi_typeof(env,argv[0],&type)!=napi_ok||type!=napi_function){
    napi_throw_type_error(env,nullptr,"callback must be a function");
    return nullptr;
  }
  if(running.exchange(true)){
    napi_value value;
    napi_get_boolean(env,true,&value);
    return value;
  }
  napi_value name;
  napi_create_string_utf8(env,"xingjing-global-hook",NAPI_AUTO_LENGTH,&name);
  if(napi_create_threadsafe_function(env,argv[0],nullptr,name,64,1,nullptr,nullptr,nullptr,deliver,&delivery)!=napi_ok){
    running=false;
    napi_throw_error(env,nullptr,"failed to create hook dispatch");
    return nullptr;
  }
  secureReset=false;
  worker=std::thread(capture);
  napi_value value;
  napi_get_boolean(env,true,&value);
  return value;
}

napi_value stop(napi_env env,napi_callback_info){
  running=false;
  if(captureLoop)CFRunLoopStop(captureLoop);
  if(worker.joinable())worker.join();
  if(delivery){
    napi_release_threadsafe_function(delivery,napi_tsfn_abort);
    delivery=nullptr;
  }
  napi_value value;
  napi_get_undefined(env,&value);
  return value;
}

napi_value initialize(napi_env env,napi_value exports){
  napi_property_descriptor properties[]={
    {"checkPermission",nullptr,checkPermission,nullptr,nullptr,nullptr,napi_default,nullptr},
    {"requestPermission",nullptr,requestPermission,nullptr,nullptr,nullptr,napi_default,nullptr},
    {"start",nullptr,start,nullptr,nullptr,nullptr,napi_default,nullptr},
    {"stop",nullptr,stop,nullptr,nullptr,nullptr,napi_default,nullptr}
  };
  napi_define_properties(env,exports,sizeof(properties)/sizeof(properties[0]),properties);
  return exports;
}

}

NAPI_MODULE(native_hook,initialize)
