const fs = require('fs');

let code = fs.readFileSync('src/Servix.tsx', 'utf-8');

// replace imports
code = code.replace(
  'import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";',
  'import React, { useState, useEffect, useRef, useMemo, useCallback, lazy, Suspense } from "react";\nimport { useQuery } from "@tanstack/react-query";\nimport SearchBox from "./components/SearchBox";\nimport ServixChat from "./components/ServixChat";\n\nconst AdminPanel = lazy(() => import("./components/AdminPanel"));'
);

// find professionals useState and replace with react-query
code = code.replace(
  'const [professionals, setProfessionals] = useState<any[]>([]);',
  `const { data: qPros, isLoading: isProsLoading } = useQuery({ queryKey: ['professionals'], queryFn: async () => { const snap = await getDocs(query(collection(db, "users"), where("userType", "==", "pro"), limit(50))); return snap.docs.map(doc => ({ id: doc.id, ...doc.data() })).filter((x: any) => !x.isAI); }, staleTime: 60 * 1000 * 5 });\n  const professionals = useMemo(() => [...STATIC_AI_PROS, ...(qPros || [])], [qPros]);`
);

// remove the useEffect fetching professionals
code = code.replace(
  /useEffect\(\(\) => \{\n    const q = query\(collection\(db, "users"\), where\("userType", "==", "pro"\), limit\(50\)\);\n    const unsub = onSnapshot\(q, \(snapshot\) => \{\n      const pros: any\[\] = \[\];\n      snapshot\.forEach\(doc => \{\n        if \(!doc\.data\(\)\.isAI\) pros\.push\(\{ id: doc\.id, \.\.\.doc\.data\(\) \}\);\n      \}\);\n      setProfessionals\(\[\.\.\.STATIC_AI_PROS, \.\.\.pros\]\);\n    \}\);\n    return unsub;\n  \}, \[\]\);/g,
  ''
);

// remove the showAdminPanel
code = code.replace(
  /\{showAdminPanel && <AdminPanel onClose=\{\(\) => setShowAdminPanel\(false\)\} \/>\}/g,
  `{showAdminPanel && <Suspense fallback={<div/>}><AdminPanel onClose={() => setShowAdminPanel(false)} /></Suspense>}`
);

// find search box and replace with <SearchBox onSearch={setSearchQuery} />
code = code.replace(
  /<div style=\{\{ position: "relative" \}\}>\n                      <Search size=\{18\} style=\{\{ position: "absolute", left: 16, top: 14, color: "var\(--t2\)" \}\} \/>\n                      <input value=\{searchQuery\} onChange=\{e => setSearchQuery\(e.target.value\)\} placeholder="Ex: Eletricista, Encanador" style=\{\{ width: "100%", background: "var\(--bg3\)", border: "1px solid var\(--border\)", borderRadius: 16, padding: "12px 16px 12px 44px", color: "#FFF", fontSize: 15, outline: "none" \}\} \/>\n                    <\/div>/g,
  '<SearchBox onSearch={setSearchQuery} />'
);

// remove the Chat Modal content and use ServixChat
// find the block `{activeChat && (` down to `</motion.div>\n              )}`
const startIndex = code.indexOf('{activeChat && (');
if (startIndex !== -1) {
  const motionDivIndex = code.indexOf('<motion.div initial={{ x: "100%" }}', startIndex);
  if (motionDivIndex !== -1) {
    const endMotionDivIndex = code.indexOf('</motion.div>', motionDivIndex) + '</motion.div>'.length;
    const blockToReplace = code.substring(startIndex, endMotionDivIndex + '\n              )}'.length);
    if(blockToReplace.includes('chatMessages.map') && blockToReplace.includes('setChatInput')) {
      code = code.replace(blockToReplace, `{activeChat && (
                <ServixChat activeChat={activeChat} user={user} onClose={() => setActiveChat(null)} />
              )}`);
    } else {
      console.log('Did not match the exact Chat block');
    }
  }
}

// remove Chat variables because they're inside ServixChat now
code = code.replace(/const \[chatMessages, setChatMessages\] = useState<any\[\]>\(\[\]\);\n/g, '');
code = code.replace(/const \[chatInput, setChatInput\] = useState\(""\);\n/g, '');
code = code.replace(/const chatScrollRef = useRef<HTMLDivElement>\(null\);\n/g, '');

// remove chat effect
const chatEffectRegex = /useEffect\(\(\) => \{\n    if \(!activeChat \|\| !user\) return;\n    const chatId = user\.uid < activeChat\.id \? `\$\{user\.uid\}_\$\{activeChat\.id\}` : `\$\{activeChat\.id\}_\$\{user\.uid\}`;\n    const q = query\(collection\(db, "chats", chatId, "messages"\), orderBy\("createdAt", "asc"\), limit\(100\)\);\n    const unsub = onSnapshot\(q, \(snapshot\) => \{\n      const msgs: any\[\] = \[\];\n      snapshot\.forEach\(doc => msgs\.push\(\{ id: doc\.id, \.\.\.doc\.data\(\) \}\)\);\n      msgs\.sort\(\(a, b\) => a\.createdAt - b\.createdAt\);\n      setChatMessages\(msgs\);\n    \}\);\n    return unsub;\n  \}, \[activeChat, user\]\);\n/g;
code = code.replace(chatEffectRegex, '');

// remove chat scroll effect
const chatScrollEffectRegex = /useEffect\(\(\) => \{\n    if \(chatScrollRef\.current\) chatScrollRef\.current\.scrollTop = chatScrollRef\.current\.scrollHeight;\n  \}, \[chatMessages\]\);\n/g;
code = code.replace(chatScrollEffectRegex, '');

// remove sendChatMessage function
const sendChatRegex = /const sendChatMessage = async \(\) => \{[\s\S]*?\}\n  \}\;/g;
code = code.replace(sendChatRegex, '');

const adminRegex = /function AdminPanel\(\[\s\S]*?\n\}\n/g;
code = code.replace(adminRegex, '');


fs.writeFileSync('src/Servix.tsx', code);
