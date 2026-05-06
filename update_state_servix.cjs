const fs = require('fs');

let content = fs.readFileSync('src/Servix.tsx', 'utf8');

content = content.replace(
  /const \[matches, setMatches\] = useState<any\[\]>\(\[\]\);/,
  `const [matches, setMatches] = useState<any[]>([]);
  const [pendingRequests, setPendingRequests] = useState<any[]>([]);
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [filterCategory, setFilterCategory] = useState("");
  const [searchQuery, setSearchQuery] = useState("");`
);

content = content.replace(
  /const isAdmin = user\?\.email === "dgwillian22@gmail\.com";/,
  `const isAdmin = user?.email === "dgwillian22@gmail.com";

  useEffect(() => {
    if (!user || !userType) return;
    if (userType === 'client') {
      const q = query(collection(db, "likes"), where("fromId", "==", user.uid), where("status", "==", "accepted"));
      const unsub = onSnapshot(q, snap => {
        const ms = [];
        snap.forEach(d => ms.push({ id: d.id, ...d.data(), matchId: d.id, chatUserId: d.data().toId, name: d.data().toName, img: d.data().toImg }));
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
        snap.forEach(d => ms.push({ id: d.id, ...d.data(), matchId: d.id, chatUserId: d.data().fromId, name: d.data().fromName, img: d.data().fromImg }));
        setMatches(ms);
      });
      
      return () => { unsubPending(); unsubMatches(); };
    }
  }, [user, userType]);`
);

content = content.replace(
  /const feedList = professionals\.filter\(p => !swipedIds\.has\(p\.id\) && p\.id !== user\?\.uid\);/,
  `const feedList = professionals.filter(p => {
    if (p.id === user?.uid) return false;
    if (swipedIds.has(p.id)) return false;
    if (filterCategory && !p.tags?.includes(filterCategory)) return false;
    if (searchQuery && !p.name?.toLowerCase().includes(searchQuery.toLowerCase()) && !p.role?.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });`
);

content = content.replace(
  /const handleSwipe = \(dir: "left"\|"right", pro: any\) => \{[\s\S]*?    \}\n  \};/m,
  `const handleSwipe = async (dir: "left"|"right", pro: any) => {
    setSwipedIds(prev => new Set(prev).add(pro.id));
    setStats(prev => ({ ...prev, swipes: (prev.swipes || 0) + 1 }));
    if (dir === "right") {
      if (userType === 'client') {
        const likeId = \`\${user.uid}_\${pro.id}\`;
        try {
          await setDoc(doc(db, "likes", likeId), {
            fromId: user.uid,
            fromName: user.name || "Cliente",
            fromImg: userPhotos[0] || user.photoURL || "",
            toId: pro.id,
            toName: pro.name || "Profissional",
            toImg: pro.photoURL || pro.img || "",
            status: "pending",
            createdAt: serverTimestamp()
          });
        } catch(e) { console.error(e) }

        if (pro.isAI) {
          setTimeout(async () => {
            try {
              await updateDoc(doc(db, "likes", likeId), { status: "accepted" });
              setShowMatchModal(pro);
            } catch(e) {}
          }, 2000);
        }
      }
    }
  };

  const acceptRequest = async (req: any) => {
    try {
      await updateDoc(doc(db, "likes", req.id), { status: "accepted" });
      setShowMatchModal({ id: req.fromId, name: req.fromName, img: req.fromImg });
    } catch(e) {}
  };

  const rejectRequest = async (req: any) => {
    try {
      await deleteDoc(doc(db, "likes", req.id));
    } catch(e) {}
  };`
);

fs.writeFileSync('src/Servix.tsx', content);
console.log('Patch 1 applied');
