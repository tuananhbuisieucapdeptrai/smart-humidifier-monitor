import { useState } from 'react'

function DeviceNameEditor({ name, saving, onSave }) {
  const [isEditing, setIsEditing] = useState(false)
  const [draftName, setDraftName] = useState(name)

  async function handleSubmit(event) {
    event.preventDefault()
    const nextName = draftName.trim()
    if (!nextName || nextName === name) {
      setIsEditing(false)
      setDraftName(name)
      return
    }

    const saved = await onSave(nextName)
    if (saved !== false) {
      setIsEditing(false)
    }
  }

  if (isEditing) {
    return (
      <form className="device-name-editor is-editing" onSubmit={handleSubmit}>
        <input
          aria-label="Device name"
          maxLength={48}
          value={draftName}
          onChange={(event) => setDraftName(event.target.value)}
          autoFocus
        />
        <button type="submit" disabled={saving}>
          {saving ? 'Saving' : 'Save'}
        </button>
        <button type="button" onClick={() => { setDraftName(name); setIsEditing(false) }}>
          Cancel
        </button>
      </form>
    )
  }

  return (
    <button className="device-name-editor" type="button" onClick={() => { setDraftName(name); setIsEditing(true) }}>
      <span>{name}</span>
      <strong>Rename</strong>
    </button>
  )
}

export default DeviceNameEditor
