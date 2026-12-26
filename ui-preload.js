const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('api', {
  onCmd: f => ipcRenderer.on('cmd', (_, c, a) => f(c, a)),
  invoke: (c, a) => /^(cfg|ext|tr|pw|tab):/.test(c) ? ipcRenderer.invoke(c, a) : null,
  list: () => ipcRenderer.invoke('pw:list'),
  copy: (o, u) => ipcRenderer.invoke('pw:copy', o, u),
  del: (o, u) => ipcRenderer.invoke('pw:del', o, u)
});
