const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

const targetStart = `{screen==="app" && (`;
const targetEnd = `    )}
    </AnimatePresence>
  );
}`;

const startIndex = code.indexOf(targetStart);
if (startIndex !== -1) {
  const replacement = `{screen==="app" && (
         <motion.div key="app" initial={{opacity: 0}} animate={{opacity: 1}} transition={{duration: 1.0}} className={theme} style={{position: "fixed", inset: 0, zIndex: 1, background: "var(--bg)"}}>
            <SwipeApp user={user} onLogout={logout} />
         </motion.div>
    )}
    </AnimatePresence>
  );
}`;
  const endIndex = code.lastIndexOf(targetEnd) + targetEnd.length;
  code = code.substring(0, startIndex) + replacement + code.substring(endIndex);
  fs.writeFileSync('src/App.tsx', code);
  console.log('Replaced successfully');
} else {
  console.log('Could not find target');
}
