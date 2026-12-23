/** A rising candlestick wearing a cape. */
export const Mark = ({ size = 40 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 240 240" aria-hidden="true">
    <rect width="240" height="240" rx="62" fill="#00363F" />
    <path d="M92 74C128 60 156 84 214 52C204 98 222 132 200 190C174 170 146 190 104 176Z" fill="#E0246F" />
    <path d="M150 78C158 110 152 146 158 180M182 72C186 106 180 142 186 178" stroke="#A80F4E" strokeWidth="7" strokeLinecap="round" fill="none" />
    <path d="M84 30V212" stroke="#F7FBFC" strokeWidth="13" strokeLinecap="round" /><rect x="46" y="62" width="76" height="118" rx="20" fill="#F7FBFC" />
    <circle cx="106" cy="84" r="17" fill="#F8B21C" /><path d="m106 73 3.3 7 7.4.9-5.5 5.1 1.5 7.4-6.7-3.7-6.7 3.7 1.5-7.4-5.5-5.1 7.4-.9Z" fill="#00363F" />
  </svg>
);
export const Logo = ({ size = 44 }: { size?: number }) => <div className="logo"><Mark size={size} /><b>Cape<br />Street</b></div>;
