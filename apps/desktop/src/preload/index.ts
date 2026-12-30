import { contextBridge, ipcRenderer } from "electron";

const call = (ch: string) => (...args: unknown[]) => ipcRenderer.invoke(ch, ...args);
const methods = [
  "list",
  "read",
  "write",
  "create",
  "moveToTrash",
  "restoreFromTrash",
  "rename",
  "deletePermanently",
  "recover",
  "resolveRecovery",
];

contextBridge.exposeInMainWorld("markdoist", {
  info: call("app:info"),
  settings: { get: call("settings:get"), setTheme: call("settings:theme"), setQuietRows: call("settings:quiet-rows") },
  folder: { choose: call("folder:choose"), set: call("folder:set") },
  ics: { choose: call("ics:choose") },
  openExternal: call("open:external"),
  copyText: call("clipboard:write"),
  storage: Object.fromEntries(methods.map((m) => [m, call(`storage:${m}`)])),
  kv: { get: call("kv:get"), set: call("kv:set"), delete: call("kv:delete") },
  dictation: {
    status: call("dictation:status"),
    setKey: call("dictation:setKey"),
    clearKey: call("dictation:clearKey"),
    check: call("dictation:check"),
    setSettings: call("dictation:setSettings"),
    run: call("dictation:run"),
    title: call("dictation:title"),
    checklist: call("dictation:checklist"),
    model: {
      status: call("dictation:model:status"),
      download: call("dictation:model:download"),
      cancel: call("dictation:model:cancel"),
      warm: call("dictation:model:warm"),
      remove: call("dictation:model:remove"),
      onProgress(fn: (s: unknown) => void) {
        const h = (_e: unknown, s: unknown) => fn(s);
        ipcRenderer.on("dictation:model:progress", h);
        return () => ipcRenderer.removeListener("dictation:model:progress", h);
      },
    },
    onPhase(fn: (p: string) => void) {
      const h = (_e: unknown, p: string) => fn(p);
      ipcRenderer.on("dictation:phase", h);
      return () => ipcRenderer.removeListener("dictation:phase", h);
    },
  },
  share: {
    get: call("share:get"),
    patch: call("share:patch"),
    open: call("share:open"),
    close: call("share:close"),
    onEvent(fn: (id: string, e: unknown) => void) {
      const h = (_e: unknown, id: string, e: unknown) => fn(id, e);
      ipcRenderer.on("share:event", h);
      return () => ipcRenderer.removeListener("share:event", h);
    },
  },
  onStorageChanged(fn: (overflow: boolean) => void) {
    const h = (_e: unknown, overflow: boolean) => fn(overflow);
    ipcRenderer.on("storage:changed", h);
    return () => ipcRenderer.removeListener("storage:changed", h);
  },
  onFocus(fn: () => void) {
    const h = () => fn();
    ipcRenderer.on("app:focus", h);
    return () => ipcRenderer.removeListener("app:focus", h);
  },
});
