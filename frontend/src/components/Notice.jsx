function Notice({ message, onDismiss }) {
  if (!message) return null

  return (
    <button className="notice" type="button" onClick={onDismiss}>
      {message}
    </button>
  )
}

export default Notice
