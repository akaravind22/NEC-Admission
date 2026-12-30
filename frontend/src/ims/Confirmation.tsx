import { createContext, useContext, useRef, useState, type ReactNode } from 'react'
import { Modal } from '../shared'

const Confirmation = createContext<(message: string) => Promise<boolean>>(async () => false)

export function ConfirmationProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState('')
  const pending = useRef<((confirmed: boolean) => void) | null>(null)
  function finish(confirmed: boolean) {
    pending.current?.(confirmed)
    pending.current = null
    setMessage('')
  }
  return (
    <Confirmation.Provider
      value={(text) => {
        if (pending.current) return Promise.resolve(false)
        return new Promise((resolve) => {
          pending.current = resolve
          setMessage(text)
        })
      }}
    >
      {children}
      {message && (
        <Modal title="Confirm action" close={() => finish(false)}>
          <p>{message}</p>
          <div className="row confirm-actions">
            <button className="secondary" autoFocus onClick={() => finish(false)}>
              Cancel
            </button>
            <button className="primary" onClick={() => finish(true)}>
              Confirm
            </button>
          </div>
        </Modal>
      )}
    </Confirmation.Provider>
  )
}

export const useConfirmation = () => useContext(Confirmation)
