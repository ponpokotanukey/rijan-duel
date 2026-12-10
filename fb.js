// Firebase との接続をまとめたファイル（ふつうは編集不要）
import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js';
import { getAuth, signInAnonymously, onAuthStateChanged, GoogleAuthProvider, linkWithPopup, signInWithPopup } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, collection, doc, query, limit, onSnapshot, setDoc, getDoc, getDocFromCache, writeBatch, updateDoc, deleteDoc } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js';
import { firebaseConfig } from './firebase-config.js';

export async function connect() {
  const app = initializeApp(firebaseConfig);
  const auth = getAuth(app);
  let db;
  try { db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) }); }
  catch { db = initializeFirestore(app, {}); }
  const user = await new Promise((res, rej) => {
    const off = onAuthStateChanged(auth, u => { if (u) { off(); res(u); } }, rej);
    if (!auth.currentUser) signInAnonymously(auth).catch(rej);
  });
  return {
    uid: user.uid,
    isAnonymous: () => auth.currentUser?.isAnonymous ?? true,
    watchCards(next, err) {
      return onSnapshot(query(collection(db, 'cards'), limit(1000)), { includeMetadataChanges: true }, s =>
        next(s.docs.map(d => ({ id: d.id, data: d.data() })), s.metadata.fromCache), err);
    },
    watchProfile(uid, next, err) {
      return onSnapshot(doc(db, 'users', uid), { includeMetadataChanges: true }, s => next(s.exists() ? s.data() : null, s.metadata.fromCache), err);
    },
    saveProfile: (uid, data) => setDoc(doc(db, 'users', uid), data),
    async addCard(id, row, dataURL) {
      const b = writeBatch(db);
      b.set(doc(db, 'imgs', id), { d: dataURL, owner: row.creator });
      b.set(doc(db, 'cards', id), row);
      await b.commit();
    },
    async getImg(id, v = 0) {
      const r = doc(db, 'imgs', id);
      let s = null; try { s = await getDocFromCache(r); } catch {}
      if (!s || !s.exists() || (Number(s.data().v) || 0) < v) s = await getDoc(r);
      return s.exists() ? s.data().d : null;
    },
    async setImg(id, dataURL, v) {
      const b = writeBatch(db);
      b.update(doc(db, 'imgs', id), { d: dataURL, v });
      b.update(doc(db, 'cards', id), { imgV: v });
      await b.commit();
    },
    async deleteCard(id) {
      const b = writeBatch(db);
      b.delete(doc(db, 'cards', id));
      b.delete(doc(db, 'imgs', id));
      await b.commit();
    },
    createRoom: (code, data) => setDoc(doc(db, 'rooms', code), data),
    async getRoom(code) { const s = await getDoc(doc(db, 'rooms', code)); return s.exists() ? s.data() : null; },
    updateRoom: (code, data) => updateDoc(doc(db, 'rooms', code), data),
    deleteRoom: code => deleteDoc(doc(db, 'rooms', code)),
    watchRoom: (code, next, err) => onSnapshot(doc(db, 'rooms', code), s => next(s.exists() ? s.data() : null), err),
    async googleLink() {
      const p = new GoogleAuthProvider();
      try { await linkWithPopup(auth.currentUser, p); return 'linked'; }
      catch (e) {
        if (e.code === 'auth/credential-already-in-use' || e.code === 'auth/email-already-in-use') { await signInWithPopup(auth, p); return 'switched'; }
        throw e;
      }
    },
  };
}
