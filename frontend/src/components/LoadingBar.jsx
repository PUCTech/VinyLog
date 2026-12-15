import './LoadingBar.css'

export default function LoadingBar({ label = 'Carregando', progress, compact = false }) {
  const percent = progress == null ? undefined : Math.round(progress * 100)
  return (
    <span
      className={compact ? 'loading-bar loading-bar--compact' : 'loading-bar'}
      role="progressbar"
      aria-label={label}
      aria-valuenow={percent}
    >
      <span style={percent == null ? undefined : { transform: 'scaleX(' + progress + ')' }} />
    </span>
  )
}
