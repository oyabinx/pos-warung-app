const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
    getProduct: (barcode) => ipcRenderer.invoke('get-product', barcode),
    saveTransaction: (data) => ipcRenderer.invoke('save-transaction', data)
});
