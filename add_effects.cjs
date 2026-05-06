const fs = require('fs');
let code = fs.readFileSync('src/Servix.tsx', 'utf8');

// Insert after locationName useEffect
code = code.replace(
  /  \}, \[\]\);\n\n  useEffect\(\(\) => \{/m,
  `  }, []);

  useEffect(() => {
    if (!user || !userType) return;
    if (userType === 'client') {
      const q = query(collection(db, "likes"), where("fromId", "==", user.uid), where("status", "==", "accepted"));
      const unsub = onSnapshot(q, snap => {
        const ms = [];
        snap.forEach(d => ms.push({ ...d.data(), id: d.data().toId, matchId: d.id, name: d.data().toName, img: d.data().toImg }));
        setMatches(ms);
      });
      return unsub;
    } else {
      const qPending = query(collection(db, "likes"), where("toId", "==", user.uid), where("status", "==", "pending"));
      const unsubPending = onSnapshot(qPending, snap => {
        const ps = [];
        snap.forEach(d => ps.push({ id: d.id, ...d.data() }));
        setPendingRequests(ps);
      });
      
      const qMatches = query(collection(db, "likes"), where("toId", "==", user.uid), where("status", "==", "accepted"));
      const unsubMatches = onSnapshot(qMatches, snap => {
        const ms = [];
        snap.forEach(d => ms.push({ ...d.data(), id: d.data().fromId, matchId: d.id, name: d.data().fromName, img: d.data().fromImg }));
        setMatches(ms);
      });
      
      return () => { unsubPending(); unsubMatches(); };
    }
  }, [user, userType]);

  useEffect(() => {`
);

fs.writeFileSync('src/Servix.tsx', code);
