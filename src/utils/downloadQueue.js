// Sıralı indirme kuyruğu: aynı anda en fazla `concurrency` iş çalışır,
// geri kalanlar 'queued' durumunda bekler. Ağ/dosya işini çağıran taraf yapar.
export const createDownloadQueue = ({ concurrency = 1 } = {}) => {
  const limit = Math.max(1, Math.floor(concurrency));
  const items = new Map(); // id -> { id, status, run, resolve, reject }
  const order = [];
  let active = 0;

  const pump = () => {
    while (active < limit) {
      const nextId = order.find((id) => items.get(id)?.status === 'queued');
      if (!nextId) {return;}
      const item = items.get(nextId);
      item.status = 'running';
      active += 1;
      Promise.resolve()
        .then(() => item.run())
        .then(
          (value) => { item.status = 'done'; item.resolve(value); },
          (error) => { item.status = 'failed'; item.reject(error); },
        )
        .finally(() => {
          active -= 1;
          finish(item.id);
          pump();
        });
    }
  };

  const finish = (id) => {
    const index = order.indexOf(id);
    if (index >= 0) {order.splice(index, 1);}
    items.delete(id);
  };

  const add = (id, run) => {
    if (items.has(id)) {return Promise.reject(new Error('Bu içerik zaten kuyrukta.'));}
    return new Promise((resolve, reject) => {
      items.set(id, { id, status: 'queued', run, resolve, reject });
      order.push(id);
      pump();
    });
  };

  // Sırada bekleyen işi iptal eder; çalışan işi iptal etmez (o kendi yolunu kullanır).
  const cancelQueued = (id) => {
    const item = items.get(id);
    if (!item || item.status !== 'queued') {return false;}
    finish(id);
    item.reject(new Error('İndirme iptal edildi.'));
    return true;
  };

  const getStatus = (id) => items.get(id)?.status || null;
  const pending = () => order.filter((id) => items.get(id)?.status === 'queued').length;

  return { add, cancelQueued, getStatus, pending };
};
