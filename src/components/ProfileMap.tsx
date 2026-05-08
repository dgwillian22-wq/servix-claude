import React from "react";

export default function ProfileMap({ locationName }: { locationName: string }) {
  if (!locationName) return null;

  return (
    <div style={{ height: 200, width: "100%", borderRadius: 16, overflow: "hidden", marginBottom: 16, position: "relative" }}>
      <iframe
        width="100%"
        height="100%"
        style={{ border: 0, pointerEvents: "none" }}
        loading="lazy"
        allowFullScreen
        referrerPolicy="no-referrer-when-downgrade"
        src={`https://maps.google.com/maps?q=${encodeURIComponent(locationName)}&t=&z=13&ie=UTF8&iwloc=&output=embed`}
      ></iframe>
      <a 
        onClick={(e) => e.stopPropagation()}
        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(locationName)}`} 
        target="_blank" 
        rel="noopener noreferrer"
        style={{ position: "absolute", inset: 0, zIndex: 10 }}
        aria-label="Abrir no Google Maps"
      />
    </div>
  );
}

