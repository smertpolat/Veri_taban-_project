import { useEffect, useState, type FormEvent } from 'react'

type Row = { id: number } & Record<string, string | number | null>
type Options = [string, string][]
type Field = {
  name: string
  label: string
  type?: 'number' | 'date' | 'password' | 'textarea'
  options?: Options | 'roomTypes'
  min?: number
  max?: number
  step?: number
  minLength?: number
  maxLength?: number
  pattern?: string
}

const statuses: Options = [['bos', 'Boş'], ['dolu', 'Dolu'], ['temizlikte', 'Temizlikte'], ['bakimda', 'Bakımda']]
const roles: Options = [['resepsiyon', 'Resepsiyon'], ['kat_gorevlisi', 'Kat görevlisi'], ['yonetici', 'Yönetici']]
const roomType: Field = { name: 'odaTipiId', label: 'Oda tipi', options: 'roomTypes' }
const name: Field = { name: 'ad', label: 'Ad', maxLength: 100 }
const price = (name: string, label: string): Field => ({ name, label, type: 'number', min: 0, max: 9999999999.99, step: 0.01 })
const sections: { path: string; label: string; fields: Field[] }[] = [
  { path: 'odalar', label: 'Odalar', fields: [
    { name: 'numara', label: 'Oda numarası', maxLength: 30 },
    { name: 'kat', label: 'Kat', type: 'number', min: -2147483648, max: 2147483647 },
    roomType, { name: 'durum', label: 'Durum', options: statuses },
  ] },
  { path: 'oda-tipleri', label: 'Oda tipleri', fields: [
    name, { name: 'kapasite', label: 'Kapasite', type: 'number', min: 1, max: 2147483647 },
    price('temelFiyat', 'Temel gecelik fiyat (TL)'),
    { name: 'aciklama', label: 'Açıklama', type: 'textarea', maxLength: 2000 },
  ] },
  { path: 'sezon-fiyatlari', label: 'Sezon fiyatları', fields: [
    roomType, { name: 'baslangicTarihi', label: 'Başlangıç tarihi', type: 'date' },
    { name: 'bitisTarihi', label: 'Bitiş tarihi', type: 'date' }, price('gecelikFiyat', 'Gecelik fiyat (TL)'),
  ] },
  { path: 'ek-hizmetler', label: 'Ek hizmetler', fields: [name, price('birimFiyat', 'Birim fiyat (TL)')] },
  { path: 'personeller', label: 'Personel', fields: [
    name, { name: 'soyad', label: 'Soyad', maxLength: 100 }, { name: 'gorev', label: 'Görev', options: roles },
    { name: 'iseGirisTarihi', label: 'İşe giriş tarihi', type: 'date' },
  ] },
]
const accountFields: Field[] = [
  { name: 'kullaniciAdi', label: 'Kullanıcı adı', pattern: '[a-zA-Z0-9._\\-]{3,50}', maxLength: 50 },
  { name: 'parola', label: 'Yeni parola', type: 'password', minLength: 8, maxLength: 72 },
]

async function request(path: string, method = 'GET', body?: Record<string, string | number>, signal?: AbortSignal) {
  const response = await fetch(`/api/yonetici/${path}`, {
    method, signal,
    headers: { Authorization: `Bearer ${sessionStorage.getItem('otelToken')}`, 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
  }).catch(() => {
    throw new Error('Sunucuya ulaşılamadı. Bağlantıyı kontrol edip tekrar deneyin.')
  })
  if (!response.ok) {
    const problem = await response.json().catch(() => null)
    const fallback: Record<number, string> = {
      400: 'Girilen bilgileri kontrol edin.', 401: 'Oturumunuz sona erdi. Tekrar giriş yapın.',
      403: 'Bu işlem için yetkiniz yok.', 404: 'Kayıt bulunamadı.', 409: 'Bu işlem kayıtlarla çakışıyor.',
    }
    throw new Error(problem?.detail || fallback[response.status] || 'İşlem tamamlanamadı. Tekrar deneyin.')
  }
  if (method === 'GET') return await response.json() as Row[]
  return []
}

export default function ManagerRecords({ onChange }: { onChange: () => void }) {
  const [section, setSection] = useState(sections[0])
  const [rows, setRows] = useState<Row[]>([])
  const [roomTypes, setRoomTypes] = useState<Options>([])
  const [accounts, setAccounts] = useState<Row[]>([])
  const [editor, setEditor] = useState<{ kind: 'record' | 'account'; row?: Row } | null>(null)
  const [deletion, setDeletion] = useState<{ path: string; label: string } | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [refresh, setRefresh] = useState(0)
  const personnel = section.path === 'personeller'
  const usesRoomTypes = section.fields.includes(roomType)
  const account = (row?: Row) => accounts.find(item => item.personelId === row?.id)

  useEffect(() => {
    const controller = new AbortController()
    const list = (path: string) => request(path, 'GET', undefined, controller.signal)
    setLoading(true)
    setLoadError('')
    Promise.all([
      list(section.path),
      usesRoomTypes ? list('oda-tipleri') : [],
      personnel ? list('personeller/hesaplar') : [],
    ]).then(([data, types, staffAccounts]) => {
      if (controller.signal.aborted) return
      setRows(data)
      setRoomTypes(types.map(row => [String(row.id), String(row.ad)]))
      setAccounts(staffAccounts)
    }).catch(reason => {
      if (!controller.signal.aborted) setLoadError(reason.message)
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false)
    })
    return () => controller.abort()
  }, [section.path, personnel, usesRoomTypes, refresh])

  function switchSection(next: typeof section) {
    if (next === section) return
    setLoading(true)
    setSection(next)
    setEditor(null)
    setDeletion(null)
    setNotice('')
    setError('')
  }

  function openEditor(kind: 'record' | 'account', row?: Row) {
    setDeletion(null)
    setError('')
    setNotice('')
    setEditor({ kind, row })
  }

  async function mutate(path: string, method: string, message: string, body?: Record<string, string | number>) {
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await request(path, method, body)
      setEditor(null)
      setDeletion(null)
      setNotice(message)
      setLoading(true)
      setRefresh(value => value + 1)
      if (section.path === 'odalar' || section.path === 'oda-tipleri') onChange()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'İşlem tamamlanamadı.')
    } finally {
      setBusy(false)
    }
  }

  const editingAccount = editor?.kind === 'account'
  const fields = editingAccount ? accountFields : section.fields
  const optionsFor = (field: Field) => field.options === 'roomTypes' ? roomTypes : field.options
  const editorValues = editingAccount ? account(editor?.row) : editor?.row

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!editor) return
    const form = new FormData(event.currentTarget)
    const body = Object.fromEntries(fields.map(field => {
      const value = String(form.get(field.name) ?? '')
      return [field.name, field.type === 'number' || field.options === 'roomTypes' ? Number(value) : field.type === 'password' ? value : value.trim()]
    }))
    if (section.path === 'sezon-fiyatlari' && String(body.bitisTarihi) <= String(body.baslangicTarihi)) {
      setError('Bitiş tarihi başlangıç tarihinden sonra olmalı.')
      return
    }
    const path = editor.row ? `${section.path}/${editor.row.id}` : section.path
    void mutate(editingAccount ? `${path}/hesap` : path, editor.row ? 'PUT' : 'POST', editingAccount ? 'Hesap kaydedildi.' : 'Kayıt kaydedildi.', body)
  }

  function display(row: Row, field: Field) {
    const value = row[field.name]
    if (value == null || value === '') return '—'
    if (field.step === 0.01) return Number(value).toLocaleString('tr-TR', { style: 'currency', currency: 'TRY' })
    if (field.type === 'date') return String(value).split('-').reverse().join('.')
    return optionsFor(field)?.find(([key]) => key === String(value))?.[1] ?? value
  }

  function confirmDelete(row: Row, isAccount = false) {
    const label = personnel ? `${row.ad} ${row.soyad}` : section.fields.slice(0, section.path === 'sezon-fiyatlari' ? 3 : 1).map(field => display(row, field)).join(' · ')
    setEditor(null)
    setError('')
    setNotice('')
    setDeletion({ path: `${section.path}/${row.id}${isAccount ? '/hesap' : ''}`, label: isAccount ? `${label} · ${account(row)?.kullaniciAdi}` : label })
  }

  return <section className="staff-panel manager-records" aria-labelledby="records-heading">
    <div className="staff-panel-heading"><h2 id="records-heading">Kayıt yönetimi</h2></div>
    <div className="manager-nav" role="group" aria-label="Yönetim bölümleri">
      {sections.map(item => <button key={item.path} type="button" aria-pressed={item === section} disabled={busy} onClick={() => switchSection(item)}>{item.label}</button>)}
    </div>
    <div className="manager-toolbar">
      <h3>{section.label}</h3>
      <button className="manager-primary" type="button" disabled={loading || busy || Boolean(loadError) || (usesRoomTypes && !roomTypes.length)} onClick={() => openEditor('record')}>Yeni kayıt</button>
    </div>
    {notice && <p className="page-message success" role="status">{notice}</p>}
    {loadError && <div className="manager-actions"><p role="alert">{loadError}</p><button type="button" onClick={() => setRefresh(value => value + 1)}>Tekrar dene</button></div>}
    {!loading && !loadError && usesRoomTypes && !roomTypes.length && <p>Yeni kayıt açmak için önce oda tipi ekleyin.</p>}
    {editor && <form className="manager-editor" key={`${editor.kind}-${editor.row?.id ?? 'new'}`} onSubmit={save}>
      <h4>{editingAccount ? `${editor.row?.ad} ${editor.row?.soyad} · Giriş hesabı` : editor.row ? 'Kaydı düzenle' : 'Yeni kayıt'}</h4>
      {editingAccount && <p>Kullanıcı adı 3–50 karakter, parola en az 8 karakter ve en fazla 72 UTF-8 baytı olmalı.</p>}
      <fieldset disabled={busy}>
        {fields.map((field, index) => {
          const value = String(editorValues?.[field.name] ?? '')
          const options = optionsFor(field)
          return <label key={field.name}>{field.label}
            {options ? <select name={field.name} defaultValue={value} autoFocus={index === 0} required>
              <option value="" disabled>Seçin</option>
              {options.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
            </select> : field.type === 'textarea' ? <textarea name={field.name} defaultValue={value} maxLength={field.maxLength} rows={3} /> :
              <input name={field.name} type={field.type ?? 'text'} defaultValue={value} autoFocus={index === 0} required
                min={field.min} max={field.max} step={field.step} minLength={field.minLength} maxLength={field.maxLength}
                pattern={field.pattern} autoComplete={field.type === 'password' ? 'new-password' : undefined} />}
          </label>
        })}
      </fieldset>
      {error && <p className="page-message error" role="alert">{error}</p>}
      <div className="manager-actions"><button className="manager-primary" disabled={busy}>{busy ? 'Kaydediliyor…' : 'Kaydet'}</button><button type="button" disabled={busy} onClick={() => setEditor(null)}>Vazgeç</button></div>
    </form>}
    {deletion && <div className="manager-editor" role="group" aria-labelledby="delete-heading">
      <h4 id="delete-heading">Silme onayı</h4><p>{deletion.label} silinsin mi?</p>
      {error && <p className="page-message error" role="alert">{error}</p>}
      <div className="manager-actions"><button type="button" autoFocus disabled={busy} onClick={() => setDeletion(null)}>Vazgeç</button><button type="button" className="manager-danger" disabled={busy} onClick={() => mutate(deletion.path, 'DELETE', 'Kayıt silindi.')}>{busy ? 'Siliniyor…' : 'Silmeyi onayla'}</button></div>
    </div>}
    {loading ? <p role="status">Kayıtlar yükleniyor…</p> : !loadError && (rows.length ? <ul className="manager-list">
      {rows.map(row => <li key={row.id}>
        <dl>{section.fields.map(field => <div key={field.name}><dt>{field.label}</dt><dd>{display(row, field)}</dd></div>)}
          {personnel && <div><dt>Giriş hesabı</dt><dd>{account(row)?.kullaniciAdi ?? 'Hesap yok'}</dd></div>}
        </dl>
        <div className="manager-actions">
          <button type="button" disabled={busy} onClick={() => openEditor('record', row)}>Düzenle</button>
          {personnel && row.gorev !== 'kat_gorevlisi' && <button type="button" disabled={busy} onClick={() => openEditor('account', row)}>{account(row) ? 'Hesabı düzenle' : 'Hesap aç'}</button>}
          {personnel && account(row) && <button type="button" disabled={busy} onClick={() => confirmDelete(row, true)}>Hesabı sil</button>}
          <button type="button" disabled={busy} onClick={() => confirmDelete(row)}>Sil</button>
        </div>
      </li>)}
    </ul> : <p>Henüz kayıt yok.</p>)}
  </section>
}
