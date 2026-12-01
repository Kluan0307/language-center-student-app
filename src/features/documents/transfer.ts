/** One focused download at a time. Old completions cannot release a newer request. */
export function createTransferGuard() {
  let active:AbortController|null=null;
  return {
    begin() { if(active)return null; active=new AbortController(); return active; },
    current(controller:AbortController) { return active===controller && !controller.signal.aborted; },
    finish(controller:AbortController) { if(active===controller)active=null; },
    cancel() { const previous=active; active=null; previous?.abort(); },
  };
}
