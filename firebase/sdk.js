// The parts of Firebase that Split uses. `npm run sdk` packs them into docs/dela/firebase.js, so the app loads no code from other sites.
export { initializeApp } from 'firebase/app';
export { initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, signInAnonymously, connectAuthEmulator } from 'firebase/auth';
export {
  getFirestore, connectFirestoreEmulator, doc, collection, getDoc, getDocsFromServer, onSnapshot, runTransaction, writeBatch,
  setDoc, deleteDoc, updateDoc, FieldPath, deleteField, serverTimestamp, Timestamp,
} from 'firebase/firestore';
