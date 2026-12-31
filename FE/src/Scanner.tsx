import { useState, useRef } from 'react'
import {
  Camera,
  ImagePlus,
  ScanText,
  Salad,
  Check,
  CircleHelp,
  ShieldCheck,
  LoaderCircle,
} from 'lucide-react'
import { readLabel } from './logic'
import { classify, recognize } from './ai'
type Actions = {
  ask: () => void
  share: (dish: string) => void
  allergies: string[]
  edit: () => void
}
export function Scanner({ ask, share, allergies, edit }: Actions) {
  const [photo, setPhoto] = useState('')
  const [label, setLabel] = useState(true)
  const [text, setText] = useState('')
  const [confidence, setConfidence] = useState<number>()
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [choices, setChoices] = useState<{ label: string; score: number }[]>([])
  const [dish, setDish] = useState('')
  const [confirmed, setConfirmed] = useState(false)
  const camera = useRef<HTMLInputElement>(null),
    file = useRef<HTMLInputElement>(null)
  const result = readLabel(text)
  function clear() {
    setText('')
    setPhoto('')
    setChoices([])
    setDish('')
    setConfirmed(false)
    setError('')
    setConfidence(undefined)
  }
  async function process(url: string) {
    clear()
    setPhoto(url)
    setBusy(label ? 'Reading label…' : 'Loading food model…')
    try {
      if (label) {
        const data = await recognize(url, setBusy)
        setText(data.text)
        setConfidence(data.confidence)
        if (!data.text.trim())
          setError(
            'Unable to verify. Try another photo or type the label below.',
          )
      } else {
        const guesses = await classify(url, setBusy)
        setChoices(
          guesses.map((c) => ({ ...c, label: c.label.replaceAll('_', ' ') })),
        )
      }
    } catch {
      setError(
        'Unable to verify this image. Enter the text or dish manually, or try again.',
      )
    } finally {
      setBusy('')
    }
  }
  async function upload(input: HTMLInputElement) {
    const picked = input.files?.[0]
    if (!picked) return
    input.value = ''
    if (picked.size > 12000000) {
      clear()
      setError('Choose an image smaller than 12 MB.')
      return
    }
    try {
      const img = await createImageBitmap(picked)
      const canvas = document.createElement('canvas'),
        scale = Math.min(1, 1900 / Math.max(img.width, img.height))
      canvas.width = img.width * scale
      canvas.height = img.height * scale
      canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height)
      img.close()
      await process(canvas.toDataURL('image/jpeg', 0.94))
    } catch {
      clear()
      setError('Could not open this photo. Try a JPEG or PNG.')
    }
  }
  const weak = confidence !== undefined && confidence < 90
  const match = [...result.found, ...result.possible].some((a) =>
    allergies.includes(a),
  )
  return (
    <>
      <div className="segment">
        {['Ingredient label', 'Meal photo'].map((name, i) => (
          <button
            key={name}
            disabled={!!busy}
            className={label === (i === 0) ? 'chosen' : ''}
            onClick={() => {
              clear()
              setLabel(i === 0)
            }}
          >
            {i ? <Salad /> : <ScanText />}
            {name}
          </button>
        ))}
      </div>
      <p>
        {label
          ? 'Photograph the complete ingredient list and warnings in English or French.'
          : 'Identify a dish, then check what to ask the vendor. First use downloads a 93 MB model.'}
      </p>
      <div className="capture">
        {photo ? <img src={photo} alt="Your scan" /> : <Camera size={42} />}
        <div className="row">
          <button
            className="primary"
            disabled={!!busy}
            onClick={() => camera.current?.click()}
          >
            <Camera />
            Take photo
          </button>
          <button
            className="secondary"
            disabled={!!busy}
            onClick={() => file.current?.click()}
          >
            <ImagePlus />
            Upload
          </button>
        </div>
        <input
          type="file"
          hidden
          ref={camera}
          accept="image/*"
          capture="environment"
          onChange={(e) => upload(e.target)}
        />
        <input
          type="file"
          hidden
          ref={file}
          accept="image/*"
          onChange={(e) => upload(e.target)}
        />
        {busy ? (
          <b role="status">
            <LoaderCircle className="animate-spin inline" /> {busy}
          </b>
        ) : (
          <button
            className="textButton"
            onClick={() => process(label ? '/sample.png' : '/food/1639557.jpg')}
          >
            Try a sample {label ? 'label' : 'meal'}
          </button>
        )}
      </div>
      <small className="muted flex gap-2">
        <ShieldCheck size={17} /> Photos stay on this device.
      </small>
      {error && (
        <p role="alert" className="caution box">
          {error}
        </p>
      )}
      {label && !busy && (
        <>
          <label>
            Review or type the original label
            <textarea
              value={text}
              placeholder="Ingredients, Contains, May contain…"
              onChange={(e) => setText(e.target.value)}
            />
          </label>
          {text.trim() && (
            <div className="box">
              {weak ? (
                <>
                  <p className="caution">
                    Unable to verify · Low OCR confidence. Retake a sharp photo
                    or transcribe the full label.
                  </p>
                  <button className="secondary" onClick={clear}>
                    Start again
                  </button>
                </>
              ) : (
                <>
                  <strong>Label matches</strong>
                  {result.lines
                    .filter((l) => l.matches.length)
                    .map((l, i) => (
                      <div
                        className={
                          (l.precaution ? 'caution' : 'danger') + ' box'
                        }
                        key={i}
                      >
                        <b>
                          {l.precaution
                            ? 'Possible traces'
                            : 'Ingredient words'}{' '}
                          · {l.matches.join(', ')}
                        </b>
                        <div>{l.line}</div>
                      </div>
                    ))}
                  {!result.found.length && !result.possible.length && (
                    <p>
                      No match detected. Check for missing text and other names.
                    </p>
                  )}
                  {allergies.length > 0 && (
                    <p>
                      {match
                        ? 'Selected allergen terms detected.'
                        : 'No selected terms detected in this text.'}
                    </p>
                  )}
                  <p>
                    OCR can miss allergens. Read the full package and ask about
                    cross-contact before deciding.
                  </p>
                </>
              )}
            </div>
          )}
        </>
      )}
      {!label && !busy && (
        <>
          {!!choices.length && (
            <>
              <h3>AI estimates · confirm the dish</h3>
              <div className="wrap">
                {choices.map((c) => (
                  <button
                    key={c.label}
                    className={'chip ' + (dish === c.label ? 'selected' : '')}
                    onClick={() => {
                      setDish(c.label)
                      setConfirmed(false)
                    }}
                  >
                    {c.label} · {(c.score * 100).toFixed(1)}%
                  </button>
                ))}
              </div>
              <p>
                Scores reflect model predictions across 101 categories.
                Ingredients and preparation are unknown.
              </p>
            </>
          )}
          <label>
            Dish name
            <input
              maxLength={75}
              placeholder="Enter or correct a dish"
              value={dish}
              onChange={(e) => {
                setDish(e.target.value)
                setConfirmed(false)
              }}
            />
          </label>
          {!confirmed ? (
            <button
              className="secondary"
              disabled={!dish.trim()}
              onClick={() => setConfirmed(true)}
            >
              <Check />
              Confirm dish
            </button>
          ) : (
            <div className="box caution">
              <b>Unable to verify ingredients from a photo</b>
              <p>
                {/fried|fries|chicken|chips/i.test(dish)
                  ? 'Is the fryer shared? What is in the coating and cooking oil?'
                  : /burger|sandwich|wrap/i.test(dish)
                    ? 'What is in the bun, sauces and fillings? Is the grill shared?'
                    : 'What is in the sauce, stock and seasoning? Are utensils shared?'}
              </p>
              {!!allergies.length && (
                <p>Could any component contain {allergies.join(', ')}?</p>
              )}
              <button className="textButton" onClick={() => share(dish)}>
                Suggest this dish on the map →
              </button>
            </div>
          )}
        </>
      )}
      <div className="row">
        <button className="secondary" onClick={edit}>
          Edit allergies
        </button>
        <button className="primary" onClick={ask}>
          <CircleHelp />
          Ask card
        </button>
      </div>
    </>
  )
}
