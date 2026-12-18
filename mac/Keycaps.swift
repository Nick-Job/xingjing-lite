import AppKit
import Carbon

// A fixed on-screen keyboard. Paint only the current state; no events or text.
struct Keycap {
 let scan:CGKeyCode
 let label:String
 let x:CGFloat
 let y:CGFloat
}
var caps=[Keycap]()
func row(_ labels:String,_ physical:[Int],_ left:CGFloat,_ line:Int){
 for (i,pair) in zip(labels,physical).enumerated(){
  let h=CGFloat(2-line)*43*0.68
  let k=1/(1-h*0.00069)
  caps.append(Keycap(scan:CGKeyCode(pair.1),label:String(pair.0),x:632+(7.5-left-0.5-CGFloat(i))*53*k,y:876+h*k))
 }
}
row("QWERTYUIOP",[12,13,14,15,17,16,32,34,31,35],1.5,1)
row("ASDFGHJKL",[0,1,2,3,5,4,38,40,37],1.75,2)
row("ZXCVBNM",[6,7,8,9,11,45,46],2.25,3)
let ink=NSColor(srgbRed:0.21,green:0.25,blue:0.36,alpha:1)
let font=NSFont.boldSystemFont(ofSize:35)
func paint(_ active:[Int]){
 if active.isEmpty{print("");fflush(stdout);return}
 let image=NSBitmapImageRep(bitmapDataPlanes:nil,pixelsWide:1680,pixelsHigh:720,bitsPerSample:8,samplesPerPixel:4,hasAlpha:true,isPlanar:false,colorSpaceName:.deviceRGB,bytesPerRow:0,bitsPerPixel:0)!
 NSGraphicsContext.current=NSGraphicsContext(bitmapImageRep:image)
 NSGraphicsContext.current!.cgContext.scaleBy(x:1.5,y:1.5)
 func box(_ x:CGFloat,_ y:CGFloat,_ w:CGFloat,_ h:CGFloat,_ r:CGFloat,_ color:NSColor){
  color.setFill();NSBezierPath(roundedRect:NSRect(x:x-w/2,y:y-h/2,width:w,height:h),xRadius:r,yRadius:r).fill()
 }
 var places=[CGPoint]()
 for id in active{
  let key=caps[id],x=key.x,y=960-key.y
  box(x,y,46,23,5,NSColor(srgbRed:1,green:0.77,blue:0.32,alpha:0.72))
  var up=y+82
  while places.contains(where:{abs($0.x-x)<73 && abs($0.y-up)<75}){up+=76}
  if up>440{continue}
  places.append(CGPoint(x:x,y:up))
  box(x,up,69,72,14,ink)
  box(x,up+1,61,62,10,NSColor(srgbRed:0.71,green:0.78,blue:0.9,alpha:1))
  box(x,up+4,61,56,10,NSColor(srgbRed:1,green:0.99,blue:0.97,alpha:1))
  let text=NSAttributedString(string:key.label,attributes:[.font:font,.foregroundColor:ink])
  text.draw(at:NSPoint(x:x-text.size().width/2,y:up+4-text.size().height/2))
 }
 NSGraphicsContext.current=nil
 if let png=image.representation(using:.png,properties:[:]){print(png.base64EncodedString());fflush(stdout)}
}
let parent=getppid()
guard parent>1, CommandLine.arguments.count==2 else{exit(1)}
let mode=CommandLine.arguments[1]
guard ["keyboard","mouse"].contains(mode) else{exit(1)}
guard CGPreflightListenEventAccess() || CGRequestListenEventAccess() else{exit(2)}
let mouse=mode=="mouse"
let types:[CGEventType]=mouse ? [.mouseMoved,.leftMouseDragged,.rightMouseDragged,.otherMouseDragged,.leftMouseDown,.leftMouseUp,.rightMouseDown,.rightMouseUp,.otherMouseDown,.otherMouseUp] : [.keyDown,.keyUp]
let mask=types.reduce(CGEventMask(0)){ $0 | (1 << $1.rawValue) }
var held=Set<Int>(), dirty=false, buttons=0
var tap:CFMachPort!
func reset(){
 if mouse {buttons=0;print("[500,500,0]");fflush(stdout)}
 else {held.removeAll();dirty=false;paint([])}
}
func receive(_ proxy:CGEventTapProxy,_ type:CGEventType,_ event:CGEvent,_ context:UnsafeMutableRawPointer?)->Unmanaged<CGEvent>?{
 defer {fflush(stdout)}
 if type == .tapDisabledByTimeout || type == .tapDisabledByUserInput {
  reset()
  if !CGPreflightListenEventAccess(){exit(2)}
  CGEvent.tapEnable(tap:tap,enable:true)
 } else if mouse {
  switch type {
  case .leftMouseDown,.leftMouseDragged: buttons |= 1
  case .leftMouseUp: buttons &= ~1
  case .rightMouseDown,.rightMouseDragged: buttons |= 2
  case .rightMouseUp: buttons &= ~2
  case .otherMouseDown: buttons |= 4
  case .otherMouseUp: buttons &= ~4
  default: break
  }
  let p=event.location
  var d=CGMainDisplayID(),n:UInt32=0
  CGGetDisplaysWithPoint(p,1,&d,&n)
  let r=CGDisplayBounds(n>0 ? d : CGMainDisplayID())
  if r.width>0 && r.height>0 {
   print("[\(Int((p.x-r.minX)*1000/r.width)),\(Int((p.y-r.minY)*1000/r.height)),\(buttons)]")
  }
 } else if IsSecureEventInputEnabled(){
  if !held.isEmpty{reset()}
 } else if let i=caps.firstIndex(where:{Int64($0.scan)==event.getIntegerValueField(.keyboardEventKeycode)}) {
  if type == .keyDown && event.getIntegerValueField(.keyboardEventAutorepeat)==0 {
   dirty=held.insert(i).inserted || dirty
  } else if type == .keyUp {dirty=(held.remove(i) != nil) || dirty}
 }
 return Unmanaged.passUnretained(event)
}
tap=CGEvent.tapCreate(tap:.cghidEventTap,place:.headInsertEventTap,options:.listenOnly,eventsOfInterest:mask,callback:receive,userInfo:nil)
guard tap != nil, let source=CFMachPortCreateRunLoopSource(nil,tap,0) else{exit(3)}
CFRunLoopAddSource(CFRunLoopGetCurrent(),source,.commonModes)
CGEvent.tapEnable(tap:tap,enable:true)
guard CGEvent.tapIsEnabled(tap:tap) else{exit(3)}
print("ready");fflush(stdout)
if !mouse {
 Timer.scheduledTimer(withTimeInterval:0.008,repeats:true){_ in
  if !held.isEmpty && IsSecureEventInputEnabled(){reset()}
  if dirty {dirty=false;autoreleasepool{paint(held.sorted())}}
 }
}
Timer.scheduledTimer(withTimeInterval:1,repeats:true){_ in
 if getppid() != parent {exit(0)}
 if !CGPreflightListenEventAccess(){exit(2)}
 if !CGEvent.tapIsEnabled(tap:tap){reset();CGEvent.tapEnable(tap:tap,enable:true)}
 if !CGEvent.tapIsEnabled(tap:tap){exit(3)}
}
RunLoop.main.run()
