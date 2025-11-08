// Project: abbk-fiche-app - Starter code (React + Firebase)
// Replace placeholders (FIREBASE config) before running.

// File: package.json (use create-react-app defaults, ensure dependencies)
/*
{
  "name": "abbk-fiche-app",
  "version": "0.1.0",
  "private": true,
  "dependencies": {
    "firebase": "^9.22.2",
    "jspdf": "^2.5.1",
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "react-router-dom": "^6.14.1",
    "@mui/material": "^5.13.7",
    "@mui/icons-material": "^5.13.6",
    "framer-motion": "^10.12.4"
  }
}
*/

// File: src/index.js
import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles.css';

const container = document.getElementById('root');
const root = createRoot(container);
root.render(<App />);

// File: src/firebase/config.js
import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

// TODO: replace with your Firebase project config
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_AUTH_DOMAIN",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_STORAGE_BUCKET",
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_APP_ID"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const storage = getStorage(app);

// File: src/App.jsx
import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Home from './pages/Home';
import CreateFiche from './pages/CreateFiche';
import SavedFiches from './pages/SavedFiches';
import Header from './components/Header';
import Footer from './components/Footer';

export default function App() {
  return (
    <Router>
      <Header />
      <main className="app-container">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/create" element={<CreateFiche />} />
          <Route path="/saved" element={<SavedFiches />} />
        </Routes>
      </main>
      <Footer />
    </Router>
  );
}

// File: src/components/Header.jsx
import React from 'react';
import { Link } from 'react-router-dom';

export default function Header() {
  return (
    <header className="header">
      <div className="container header-inner">
        <div className="brand">
          <img src="/logo192.png" alt="ABBK" className="logo" />
          <h1>ABBK PhysicsWorks - Fiche Generator</h1>
        </div>
        <nav>
          <Link to="/">Home</Link>
          <Link to="/create">Create Fiche</Link>
          <Link to="/saved">Saved Fiches</Link>
        </nav>
      </div>
    </header>
  );
}

// File: src/components/Footer.jsx
import React from 'react';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">© {new Date().getFullYear()} ABBK PhysicsWorks</div>
    </footer>
  );
}

// File: src/components/StepSelector.jsx
import React from 'react';

export default function StepSelector({ ficheData, setFicheData }) {
  const softwares = [
    'SOLIDWORKS',
    'ABAQUS',
    '3DEXPERIENCE',
    'AUTOCAD',
    'OTHER'
  ];

  const certifications = [
    'None',
    'CSWA',
    'CSWP',
    '3DEXPERIENCE CERT',
    'Custom'
  ];

  return (
    <div className="card">
      <h3>1. Choose Options</h3>
      <label>
        Software
        <select
          value={ficheData.software}
          onChange={(e) => setFicheData({ ...ficheData, software: e.target.value })}
        >
          <option value="">-- Select software --</option>
          {softwares.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </label>

      <label>
        Action Type
        <select
          value={ficheData.type}
          onChange={(e) => setFicheData({ ...ficheData, type: e.target.value })}
        >
          <option value="">-- Select type --</option>
          <option value="Formation">Formation</option>
          <option value="Installation">Installation</option>
        </select>
      </label>

      <label>
        Audience
        <select
          value={ficheData.audience}
          onChange={(e) => setFicheData({ ...ficheData, audience: e.target.value })}
        >
          <option value="">-- Select audience --</option>
          <option value="Educational">Educational</option>
          <option value="Industrial">Industrial</option>
        </select>
      </label>

      <label>
        Certification
        <select
          value={ficheData.certification}
          onChange={(e) => setFicheData({ ...ficheData, certification: e.target.value })}
        >
          {certifications.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </label>
    </div>
  );
}

// File: src/components/FichePreview.jsx
import React from 'react';

function getHeaderText({ type, audience }) {
  if (type === 'Formation') {
    return audience === 'Educational'
      ? 'FICHE PROGRAMME DE FORMATION ÉDUCATIVE'
      : "FICHE PROGRAMME D'UNE ACTION DE FORMATION";
  }
  return 'FICHE D\'INSTALLATION';
}

export default function FichePreview({ ficheData, editableFields, setEditableFields }) {
  const header = getHeaderText(ficheData);

  return (
    <div className="card fiche-preview">
      <h3>Preview</h3>
      <div className="pdf-card">
        <div className="pdf-header">
          <img src="/logo192.png" alt="ABBK" style={{width:80}} />
          <div>
            <strong>ABBK PhysicsWorks</strong>
            <div>{header}</div>
          </div>
        </div>

        <div className="pdf-body">
          <p><strong>Logiciel:</strong> {ficheData.software || '...'}</p>
          <p><strong>Type:</strong> {ficheData.type || '...'}</p>
          <p><strong>Audience:</strong> {ficheData.audience || '...'}</p>
          <p><strong>Certification:</strong> {ficheData.certification || '...'}</p>

          <hr />

          <label>
            Client:
            <input
              value={editableFields.client}
              onChange={(e) => setEditableFields({ ...editableFields, client: e.target.value })}
              placeholder="Client name"
            />
          </label>

          <label>
            Adresse:
            <input
              value={editableFields.address}
              onChange={(e) => setEditableFields({ ...editableFields, address: e.target.value })}
              placeholder="Adresse"
            />
          </label>

          <label>
            Observations:
            <textarea
              value={editableFields.observations}
              onChange={(e) => setEditableFields({ ...editableFields, observations: e.target.value })}
              placeholder="Observations"
            />
          </label>
        </div>
      </div>
    </div>
  );
}

// File: src/components/PdfGenerator.js
import jsPDF from 'jspdf';

export function generatePDF(ficheData, editableFields) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const left = 40;
  let y = 60;

  doc.setFontSize(14);
  doc.text('ABBK PhysicsWorks', left, y);
  y += 20;
  doc.setFontSize(12);
  const header = (ficheData.type === 'Formation')
    ? (ficheData.audience === 'Educational' ? 'FICHE PROGRAMME DE FORMATION ÉDUCATIVE' : "FICHE PROGRAMME D'UNE ACTION DE FORMATION")
    : 'FICHE D\'INSTALLATION';
  doc.text(header, left, y);
  y += 30;

  doc.setFontSize(11);
  doc.text(`Logiciel: ${ficheData.software || ''}`, left, y); y += 18;
  doc.text(`Type: ${ficheData.type || ''}`, left, y); y += 18;
  doc.text(`Audience: ${ficheData.audience || ''}`, left, y); y += 18;
  doc.text(`Certification: ${ficheData.certification || ''}`, left, y); y += 26;

  doc.text(`Client: ${editableFields.client || ''}`, left, y); y += 18;
  doc.text(`Adresse: ${editableFields.address || ''}`, left, y); y += 18;

  doc.text('Observations:', left, y); y += 16;
  const splitObs = doc.splitTextToSize(editableFields.observations || '', 500);
  doc.text(splitObs, left, y); y += splitObs.length * 14 + 10;

  // Footer signature placeholder
  doc.text('Signature:', left, y + 40);

  // Return blob for upload and also trigger save
  const pdfBlob = doc.output('blob');
  return { pdfBlob, save: () => doc.save(`${(ficheData.software || 'fiche')}_${Date.now()}.pdf`) };
}

// File: src/components/SaveToFirebase.js
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { addDoc, collection } from 'firebase/firestore';
import { storage, db } from '../firebase/config';

export async function saveFicheToFirebase(pdfBlob, ficheData, editableFields) {
  const filename = `fiches/${Date.now()}.pdf`;
  const storageRef = ref(storage, filename);
  await uploadBytes(storageRef, pdfBlob);
  const url = await getDownloadURL(storageRef);

  const doc = await addDoc(collection(db, 'fiches'), {
    ficheData,
    editableFields,
    pdfUrl: url,
    createdAt: new Date().toISOString()
  });
  return { id: doc.id, url };
}

// File: src/pages/Home.jsx
import React from 'react';
import { Link } from 'react-router-dom';

export default function Home() {
  return (
    <div className="page container">
      <h2>Welcome, CEO</h2>
      <p>This app helps you generate Formation & Installation fiches quickly.</p>
      <div className="actions">
        <Link className="btn" to="/create">Create New Fiche</Link>
        <Link className="btn-outline" to="/saved">View Saved Fiches</Link>
      </div>
    </div>
  );
}

// File: src/pages/CreateFiche.jsx
import React, { useState } from 'react';
import StepSelector from '../components/StepSelector';
import FichePreview from '../components/FichePreview';
import { generatePDF } from '../components/PdfGenerator';
import { saveFicheToFirebase } from '../components/SaveToFirebase';

export default function CreateFiche() {
  const [ficheData, setFicheData] = useState({
    software: '',
    type: '',
    audience: '',
    certification: ''
  });

  const [editableFields, setEditableFields] = useState({
    client: '',
    address: '',
    observations: ''
  });

  const [status, setStatus] = useState('');

  const handleGenerate = async () => {
    try {
      const { pdfBlob, save } = generatePDF(ficheData, editableFields);
      // auto-save to firebase
      setStatus('Generating PDF...');
      // trigger browser save
      save();
      setStatus('Uploading to Firebase...');
      const result = await saveFicheToFirebase(pdfBlob, ficheData, editableFields);
      setStatus(`Saved (id: ${result.id})`);
    } catch (err) {
      setStatus('Error: ' + err.message);
    }
  };

  return (
    <div className="page container grid-2">
      <div>
        <StepSelector ficheData={ficheData} setFicheData={setFicheData} />
        <div className="card">
          <h3>Actions</h3>
          <button className="btn" onClick={handleGenerate}>Generate & Save PDF</button>
          <div className="status">{status}</div>
        </div>
      </div>

      <div>
        <FichePreview ficheData={ficheData} editableFields={editableFields} setEditableFields={setEditableFields} />
      </div>
    </div>
  );
}

// File: src/pages/SavedFiches.jsx
import React, { useEffect, useState } from 'react';
import { collection, query, orderBy, getDocs } from 'firebase/firestore';
import { db } from '../firebase/config';

export default function SavedFiches() {
  const [fiches, setFiches] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const q = query(collection(db, 'fiches'), orderBy('createdAt', 'desc'));
      const snap = await getDocs(q);
      const arr = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      setFiches(arr);
      setLoading(false);
    }
    load();
  }, []);

  return (
    <div className="page container">
      <h2>Saved Fiches</h2>
      {loading ? <p>Loading...</p> : (
        <div className="list">
          {fiches.length === 0 && <p>No fiches yet.</p>}
          {fiches.map(f => (
            <div key={f.id} className="card small">
              <div><strong>{f.ficheData?.software}</strong> - {f.ficheData?.type}</div>
              <div>Created: {new Date(f.createdAt).toLocaleString()}</div>
              <div><a href={f.pdfUrl} target="_blank" rel="noreferrer">Open PDF</a></div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// File: src/styles.css
:root{
  --primary:#0b2047;
  --accent:#0077b6;
  --muted:#6b7280;
  --bg:#f5f7fb;
}
*{box-sizing:border-box}
body{font-family:Inter,Roboto,Arial,sans-serif;margin:0;background:var(--bg);color:#222}
.container{max-width:1100px;margin:0 auto;padding:20px}
.header{background:#fff;border-bottom:1px solid #eee}
.header-inner{display:flex;justify-content:space-between;align-items:center}
.brand{display:flex;gap:12px;align-items:center}
.brand h1{font-size:18px;margin:0}
.logo{width:48px}
nav a{margin-left:12px;text-decoration:none;color:var(--primary)}
.app-container{min-height:70vh;padding:30px 0}
.footer{background:#fff;border-top:1px solid #eee;padding:12px;text-align:center}
.page h2{margin-top:0}
.grid-2{display:grid;grid-template-columns:1fr 1fr;gap:18px}
.card{background:#fff;padding:16px;border-radius:8px;box-shadow:0 2px 6px rgba(0,0,0,0.04)}
.card.small{padding:10px;margin-bottom:10px}
.pdf-card{border:1px solid #ddd;padding:12px;border-radius:4px;background:#fff}
.pdf-header{display:flex;gap:12px;align-items:center}
label{display:block;margin:10px 0}
select,input,textarea{width:100%;padding:8px;margin-top:6px;border:1px solid #ddd;border-radius:6px}
.btn{background:var(--primary);color:#fff;padding:10px 14px;border:none;border-radius:6px;cursor:pointer}
.btn-outline{border:1px solid var(--primary);color:var(--primary);padding:8px 12px;border-radius:6px}
.status{margin-top:8px;color:var(--muted)}

/* end of starter code */
