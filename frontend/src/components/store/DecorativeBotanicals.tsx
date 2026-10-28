type DecorativeBotanicalsProps = {
  className?: string
  mirrored?: boolean
}

export default function DecorativeBotanicals({ className = '', mirrored = false }: DecorativeBotanicalsProps) {
  return (
    <svg
      viewBox="0 0 180 120"
      aria-hidden="true"
      className={`${mirrored ? '-scale-x-100' : ''} ${className}`}
      fill="none"
    >
      <path d="M28 111C54 83 63 54 65 12" stroke="#7A4B30" strokeWidth="2" strokeLinecap="round" />
      <path d="M64 35C44 28 36 15 38 4c18 3 27 13 26 31Z" fill="#B8C1A7" />
      <path d="M57 58C36 56 23 46 20 33c18-1 31 7 37 25Z" fill="#8D9C7A" />
      <path d="M49 79C30 82 16 76 10 65c16-5 30 0 39 14Z" fill="#C6CFB7" />
      <path d="M66 48C82 37 95 36 104 43c-10 14-22 18-38 5Z" fill="#9EAA8C" />
      <path d="M60 69C80 62 94 65 101 75c-14 10-27 9-41-6Z" fill="#B8C1A7" />
      <path d="M48 91C68 87 82 92 87 103c-15 8-28 4-39-12Z" fill="#8D9C7A" />
      <path d="M126 55c-12-10-24 5-10 17l10 9 10-9c14-12 2-27-10-17Z" stroke="#E27D60" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
