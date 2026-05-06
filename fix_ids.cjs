const fs = require('fs');
let code = fs.readFileSync('src/Servix.tsx', 'utf8');

// For client perspective: the other person is `toId`
code = code.replace(
  /snap\.forEach\(d => ms\.push\(\{ id: d\.id, \.\.\.d\.data\(\), matchId: d\.id, chatUserId: d\.data\(\)\.toId, name: d\.data\(\)\.toName, img: d\.data\(\)\.toImg \}\)\);/g,
  'snap.forEach(d => ms.push({ ...d.data(), id: d.data().toId, matchId: d.id, name: d.data().toName, img: d.data().toImg }));'
);

// For pro perspective: the other person is `fromId`
code = code.replace(
  /snap\.forEach\(d => ms\.push\(\{ id: d\.id, \.\.\.d\.data\(\), matchId: d\.id, chatUserId: d\.data\(\)\.fromId, name: d\.data\(\)\.fromName, img: d\.data\(\)\.fromImg \}\)\);/g,
  'snap.forEach(d => ms.push({ ...d.data(), id: d.data().fromId, matchId: d.id, name: d.data().fromName, img: d.data().fromImg }));'
);

fs.writeFileSync('src/Servix.tsx', code);
