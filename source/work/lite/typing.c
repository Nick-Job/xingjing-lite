// Only signal aggregate activity. No key codes, event taps, text or logs.
#include <CoreGraphics/CoreGraphics.h>
#include <unistd.h>
#include <stdio.h>
static uint32_t total(void) {
    return CGEventSourceCounterForEventType(kCGEventSourceStateCombinedSessionState,kCGEventKeyDown);
}
int main(void) {
    pid_t parent=getppid();
    uint32_t last=total();
    puts("ready"); fflush(stdout);
    while(parent!=1 && getppid()==parent){
        usleep(80000);
        uint32_t current=total();
        if(last!=current){ puts("pulse"); fflush(stdout); }
        last=current;
    }
    return 0;
}
