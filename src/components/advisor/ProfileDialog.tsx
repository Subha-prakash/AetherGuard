import { FormEvent, memo, RefObject, useState } from 'react';
import type { HouseholdProfile } from '../../types/aetherguard';
import { sanitizePlainText } from '../../utils/sanitize';

interface ProfileDialogProps {
  dialogRef: RefObject<HTMLDialogElement>;
  profile: HouseholdProfile;
  onSave: (next: HouseholdProfile) => void;
}

function ProfileField({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-xs font-semibold">
        {label}
      </label>
      <input
        id={id}
        type="text"
        required
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="min-h-[44px] px-3 rounded-lg border border-outline-variant bg-surface-container-lowest text-sm"
      />
    </div>
  );
}

function DialogHeader({ onClose }: { onClose: () => void }) {
  return (
    <div className="flex items-center justify-between">
      <h2 id="profile-dialog-title" className="font-display font-bold text-lg">
        Edit Household Context
      </h2>
      <button
        type="button"
        onClick={onClose}
        aria-label="Close household context dialog"
        className="min-h-[44px] min-w-[44px] rounded-full hover:bg-surface-container flex items-center justify-center"
      >
        <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
          close
        </span>
      </button>
    </div>
  );
}

/**
 * Accessible native modal dialog for editing household environmental context.
 */
export const ProfileDialog = memo(function ProfileDialog({
  dialogRef,
  profile,
  onSave,
}: ProfileDialogProps) {
  const [draft, setDraft] = useState<HouseholdProfile>(profile);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSave({
      housingType: sanitizePlainText(draft.housingType) || profile.housingType,
      vulnerableMembers: sanitizePlainText(draft.vulnerableMembers) || profile.vulnerableMembers,
      heatingAndCooking: sanitizePlainText(draft.heatingAndCooking) || profile.heatingAndCooking,
      commuteMode: sanitizePlainText(draft.commuteMode) || profile.commuteMode,
    });
    dialogRef.current?.close();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="profile-dialog-title"
      className="rounded-2xl p-6 max-w-md w-[92vw] bg-surface-container-lowest text-on-surface shadow-xl backdrop:bg-on-surface/40"
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <DialogHeader onClose={() => dialogRef.current?.close()} />
        <ProfileField
          id="prof-housing"
          label="Housing Type"
          value={draft.housingType}
          onChange={(v) => setDraft((p) => ({ ...p, housingType: v }))}
        />
        <ProfileField
          id="prof-vuln"
          label="Vulnerable Members"
          value={draft.vulnerableMembers}
          onChange={(v) => setDraft((p) => ({ ...p, vulnerableMembers: v }))}
        />
        <ProfileField
          id="prof-heat"
          label="Heating & Cooking"
          value={draft.heatingAndCooking}
          onChange={(v) => setDraft((p) => ({ ...p, heatingAndCooking: v }))}
        />
        <ProfileField
          id="prof-commute"
          label="Commute Mode"
          value={draft.commuteMode}
          onChange={(v) => setDraft((p) => ({ ...p, commuteMode: v }))}
        />
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className="min-h-[44px] px-4 rounded-lg bg-surface-container text-on-surface text-sm font-semibold"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="min-h-[44px] px-4 rounded-lg bg-primary text-on-primary text-sm font-semibold"
          >
            Save Context
          </button>
        </div>
      </form>
    </dialog>
  );
});
