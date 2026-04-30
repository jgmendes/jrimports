// ============================================================
//  CONFIGURAÇÃO DO FIREBASE - JR CELULARES
// ============================================================
//
//  COMO CONFIGURAR (passo a passo):
//
//  1) Acesse: https://console.firebase.google.com
//  2) Clique em "Adicionar projeto" e dê um nome (ex: jr-celulares)
//  3) Dentro do projeto, clique no ícone </> (Web) para registrar um app
//  4) Copie o objeto "firebaseConfig" que o Firebase mostrar e
//     cole exatamente no lugar do que está abaixo.
//
//  5) No menu lateral, ative:
//       - Authentication  → aba "Sign-in method" → ative "E-mail/senha"
//       - Authentication  → aba "Users" → clique "Adicionar usuário"
//                           e cadastre seu e-mail e senha (será o admin)
//       - Firestore Database → "Criar banco de dados" (modo produção)
//
//  6) Em Firestore → aba "Regras", cole ESTAS regras e publique:
//
//      rules_version = '2';
//      service cloud.firestore {
//        match /databases/{database}/documents {
//          match /phones/{doc} {
//            allow read: if true;
//            allow write: if request.auth != null;
//          }
//          match /leads/{doc} {
//            allow create: if true;
//            allow read, update, delete: if request.auth != null;
//          }
//          match /sales/{doc} {
//            allow create: if true;
//            allow read, update, delete: if request.auth != null;
//          }
//          match /visits/{doc} {
//            allow create: if true;
//            allow read, delete: if request.auth != null;
//          }
//        }
//      }
//
//  Pronto! Abra admin.html, faça login com o e-mail cadastrado
//  e comece a cadastrar os celulares. Quando alguém comprar ou
//  enviar mensagem pelo site, vai aparecer automaticamente no
//  painel nas abas "Vendas" e "Leads".
//
// ============================================================

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.13.2/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.13.2/firebase-firestore.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.13.2/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyCGaXATim7ZyaGmxUzqyss1FB57_1GVobw",
  authDomain: "jr-celularessf.firebaseapp.com",
  projectId: "jr-celularessf",
  storageBucket: "jr-celularessf.firebasestorage.app",
  messagingSenderId: "169268103697",
  appId: "1:169268103697:web:02d9ebf00d13f118863fb0",
  measurementId: "G-L7P14000HP"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);
