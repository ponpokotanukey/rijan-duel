// 理雀忘年会コーナー用の Firebase 接続（ふつうは編集不要）
import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js';
import { getAuth, signInAnonymously, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, collection, doc, query, limit, onSnapshot, setDoc, getDoc, getDocFromCache, writeBatch, updateDoc, deleteDoc, Timestamp } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js';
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
  const uid = user.uid;
  const watch = (name, next, err) => onSnapshot(query(collection(db, name), limit(2000)), s =>
    next(s.docs.map(d => ({ id: d.id, data: d.data() }))), err);
  return {
    uid,
    watchNoms: (n, e) => watch('bnk_noms', n, e),
    watchVotes: (n, e) => watch('bnk_votes', n, e),
    watchQs: (n, e) => watch('bnk_q', n, e),
    watchAns: (n, e) => watch('bnk_a', n, e),
    async addNom(id, row, dataURL) {
      const b = writeBatch(db);
      if (dataURL) b.set(doc(db, 'bnk_imgs', id), { d: dataURL, owner: uid });
      b.set(doc(db, 'bnk_noms', id), row);
      await b.commit();
    },
    async deleteNom(id, hasImg) {
      const b = writeBatch(db);
      b.delete(doc(db, 'bnk_noms', id));
      if (hasImg) b.delete(doc(db, 'bnk_imgs', id));
      await b.commit();
    },
    async getImg(id) {
      const r = doc(db, 'bnk_imgs', id);
      let s = null; try { s = await getDocFromCache(r); } catch {}
      if (!s || !s.exists()) s = await getDoc(r);
      return s.exists() ? s.data().d : null;
    },
    vote: (cat, nom) => setDoc(doc(db, 'bnk_votes', `${cat}_${uid}`), { cat, nom, uid, at: Date.now() }),
    unvote: cat => deleteDoc(doc(db, 'bnk_votes', `${cat}_${uid}`)),
    addQ: (id, row) => setDoc(doc(db, 'bnk_q', id), { ...row, openAt: Timestamp.fromMillis(row.openMs) }),
    setAnswer: (id, answer) => updateDoc(doc(db, 'bnk_q', id), { answer }),
    deleteQ: id => deleteDoc(doc(db, 'bnk_q', id)),
    answer: (q, name, text) => setDoc(doc(db, 'bnk_a', `${q}_${uid}`), { q, uid, name, text, at: Date.now(), hit: false }),
    deleteAns: q => deleteDoc(doc(db, 'bnk_a', `${q}_${uid}`)),
    setHit: (id, hit) => updateDoc(doc(db, 'bnk_a', id), { hit }),
  };
}
