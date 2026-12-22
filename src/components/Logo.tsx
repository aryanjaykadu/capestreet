/** A rising candlestick wearing a cape. */
export const Mark = ({ size = 40 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 240 240" aria-hidden="true">
    <defs><linearGradient id="lg-bg" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#2C2150" /><stop offset="1" stopColor="#4B2A5E" /></linearGradient><linearGradient id="lg-cape" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#F19DBB" /><stop offset=".55" stopColor="#C4527F" /><stop offset="1" stopColor="#8E3A72" /></linearGradient><linearGradient id="lg-body" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#FFFDF7" /><stop offset="1" stopColor="#BFD9F5" /></linearGradient></defs>
    <rect width="240" height="240" rx="62" fill="url(#lg-bg)" />
    <path d="M92 74C128 60 156 84 214 52C204 98 222 132 200 190C174 170 146 190 104 176Z" fill="url(#lg-cape)" />
    <path d="M150 78C158 110 152 146 158 180M182 72C186 106 180 142 186 178" stroke="#7A2E63" strokeWidth="7" strokeLinecap="round" fill="none" opacity=".45" />
    <path d="M84 30V212" stroke="#BFD9F5" strokeWidth="13" strokeLinecap="round" /><rect x="46" y="62" width="76" height="118" rx="20" fill="url(#lg-body)" /><path d="M62 80v52" stroke="#fff" strokeWidth="9" strokeLinecap="round" />
    <circle cx="106" cy="84" r="17" fill="#F3C65B" /><path d="m106 73 3.3 7 7.4.9-5.5 5.1 1.5 7.4-6.7-3.7-6.7 3.7 1.5-7.4-5.5-5.1 7.4-.9Z" fill="#8A5F14" />
  </svg>
);
export const Logo = ({ size = 44 }: { size?: number }) => <div className="logo"><Mark size={size} /><b>Cape<br />Street</b></div>;
