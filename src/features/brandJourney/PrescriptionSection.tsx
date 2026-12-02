import { useState, type ChangeEvent, type FormEvent } from 'react';
import { FileText, Stethoscope, Trash2, Upload } from 'lucide-react';
import { Button, Card, Notice } from '@/ui';

export interface ShelfPrescription {
  id: string;
  medication: string;
  prescribedBy?: string;
  notes?: string;
  attachmentDataUrl?: string;
  addedOn: string;
}

interface PrescriptionSectionProps {
  prescriptions: readonly ShelfPrescription[];
  specialistTitle: string;
  onAdd: (entry: Omit<ShelfPrescription, 'id' | 'addedOn'>) => void;
  onRemove: (id: string) => void;
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.readAsDataURL(file);
  });
}

export function PrescriptionSection({
  prescriptions,
  specialistTitle,
  onAdd,
  onRemove
}: PrescriptionSectionProps) {
  const [medication, setMedication] = useState('');
  const [prescribedBy, setPrescribedBy] = useState('');
  const [notes, setNotes] = useState('');
  const [attachmentDataUrl, setAttachmentDataUrl] = useState<string | undefined>(undefined);
  const [fileName, setFileName] = useState<string | null>(null);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readAsDataUrl(file);
      setAttachmentDataUrl(dataUrl);
      setFileName(file.name);
    } catch {
      setFileName(null);
      setAttachmentDataUrl(undefined);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!medication.trim()) return;
    onAdd({
      medication: medication.trim(),
      prescribedBy: prescribedBy.trim() || undefined,
      notes: notes.trim() || undefined,
      attachmentDataUrl
    });
    setMedication('');
    setPrescribedBy('');
    setNotes('');
    setAttachmentDataUrl(undefined);
    setFileName(null);
  };

  return (
    <Card className="space-y-4">
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <Stethoscope className="w-4 h-4 text-[var(--green-btn)]" aria-hidden="true" />
          <h2 className="text-lg font-extrabold m-0">Doctor prescriptions &amp; treatments</h2>
        </div>
        <p className="text-xs text-[var(--ink-muted)] m-0">
          Visited a doctor or dermatologist? Add any prescribed creams, tablets, or lotions so your{' '}
          {specialistTitle} knows what you’re already using.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="grid gap-2.5 sm:grid-cols-2">
          <label className="flex flex-col gap-1">
            <span className="text-xs font-bold">Prescribed medication / treatment</span>
            <input
              type="text"
              value={medication}
              onChange={(e) => setMedication(e.target.value)}
              placeholder="e.g. Tretinoin 0.025% cream, Oral Minoxidil"
              aria-label="Prescribed medication or treatment"
              className="min-h-[44px] px-3.5 py-2 rounded-[12px] border border-[var(--border)] bg-[var(--card)] text-sm"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-xs font-bold">Doctor / clinic (optional)</span>
            <input
              type="text"
              value={prescribedBy}
              onChange={(e) => setPrescribedBy(e.target.value)}
              placeholder="e.g. Dr. Rao · Derm visit"
              aria-label="Doctor or clinic"
              className="min-h-[44px] px-3.5 py-2 rounded-[12px] border border-[var(--border)] bg-[var(--card)] text-sm"
            />
          </label>
        </div>

        <label className="flex flex-col gap-1">
          <span className="text-xs font-bold">Dosage or notes for the expert (optional)</span>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g. Twice a week at night — avoid layering strong acids"
            aria-label="Prescription dosage or notes"
            className="min-h-[44px] px-3.5 py-2 rounded-[12px] border border-[var(--border)] bg-[var(--card)] text-sm"
          />
        </label>

        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[var(--border)] bg-[var(--card-muted)] text-xs font-bold cursor-pointer hover:border-[var(--green-btn)]">
            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              {fileName ? `Attached: ${fileName}` : 'Attach prescription photo (optional)'}
            </span>
            <input type="file" accept="image/*" onChange={handleFileChange} className="sr-only" />
          </label>

          <Button type="submit" disabled={!medication.trim()}>
            <FileText className="w-4 h-4 mr-1.5" aria-hidden="true" />
            Add prescription
          </Button>
        </div>
      </form>

      {prescriptions.length > 0 ? (
        <div className="space-y-2 pt-1">
          {prescriptions.map((p) => (
            <div
              key={p.id}
              className="flex items-start justify-between gap-3 p-3 rounded-[14px] border border-[var(--border)] bg-[var(--card-muted)] text-sm"
            >
              <div className="flex items-start gap-3 min-w-0">
                {p.attachmentDataUrl && (
                  <img
                    src={p.attachmentDataUrl}
                    alt={`Prescription for ${p.medication}`}
                    className="w-11 h-11 rounded-lg object-cover border border-[var(--border)] bg-white shrink-0"
                  />
                )}
                <div className="min-w-0 space-y-0.5">
                  <div className="font-bold text-[var(--ink)]">{p.medication}</div>
                  {p.prescribedBy && (
                    <div className="text-xs text-[var(--ink-muted)]">{p.prescribedBy}</div>
                  )}
                  {p.notes && <div className="text-xs text-[var(--ink)]">{p.notes}</div>}
                </div>
              </div>
              <button
                type="button"
                aria-label={`Remove ${p.medication}`}
                onClick={() => onRemove(p.id)}
                className="p-1.5 rounded-full text-[var(--ink-muted)] hover:text-[#c92a2a] cursor-pointer shrink-0"
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      ) : (
        <Notice>
          Stored on this device only so your {specialistTitle} can keep your routine safe. Not
          medical advice.
        </Notice>
      )}
    </Card>
  );
}
