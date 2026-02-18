import React, { useState, useRef } from 'react';
import { Download, Upload, LogOut, Plus } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { storage } from '../../utils/storage';
import { useAuth } from '../../hooks/useAuth';
import type { LoyaltyCard, CodeFormat } from '../../types';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  onAddCard: () => void;
  cards: LoyaltyCard[];
  onImportCards: (cardData: { name: string; code: string; codeFormat: CodeFormat; color: string; icon: string; isFavorite?: boolean }) => Promise<unknown>;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  onClose,
  onAddCard,
  cards,
  onImportCards,
}) => {
  const { signOut } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importStatus, setImportStatus] = useState<string | null>(null);

  const handleExport = () => {
    const data = JSON.stringify({ cards, exportedAt: new Date().toISOString() });
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.download = `loyalty-cards-backup-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const { cards: importedCards } = storage.importData(text);

      if (importedCards && Array.isArray(importedCards)) {
        await Promise.all(
          importedCards.map((card) =>
            onImportCards({
              name: card.name,
              code: card.code,
              codeFormat: card.codeFormat,
              color: card.color,
              icon: card.icon,
              isFavorite: card.isFavorite,
            })
          )
        );
        setImportStatus(`Imported ${importedCards.length} cards successfully!`);
      } else {
        setImportStatus('No cards found in file');
      }

      setTimeout(() => setImportStatus(null), 3000);
    } catch {
      setImportStatus('Failed to import - invalid file format');
      setTimeout(() => setImportStatus(null), 3000);
    }

    // Reset file input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <Modal open={open} onOpenChange={(isOpen) => !isOpen && onClose()} title="Settings">
      <div className="space-y-6">
        {/* Add Card */}
        <section>
          <button
            onClick={() => { onClose(); onAddCard(); }}
            className="w-full flex items-center justify-center gap-2 py-3 px-4
                       border-2 border-phosphor-green rounded-lg
                       hover:bg-phosphor-dim/20
                       text-phosphor-green transition-all cursor-pointer"
          >
            <Plus size={18} />
            <span>ADD NEW CARD</span>
          </button>
        </section>

        {/* Data Section */}
        <section>
          <h3 className="text-phosphor-dim text-sm mb-3">
            {'>'} DATA
          </h3>
          <div className="border border-phosphor-dim/30 rounded-lg p-4 space-y-3">
            {/* Export button */}
            <button
              onClick={handleExport}
              className="w-full flex items-center justify-center gap-2 py-3 px-4
                         border border-phosphor-dim rounded-lg
                         hover:border-phosphor-green hover:bg-phosphor-dim/10
                         text-phosphor-green transition-all"
            >
              <Download size={18} />
              <span>EXPORT CARDS</span>
            </button>

            {/* Import button */}
            <button
              onClick={handleImportClick}
              className="w-full flex items-center justify-center gap-2 py-3 px-4
                         border border-phosphor-dim rounded-lg
                         hover:border-phosphor-green hover:bg-phosphor-dim/10
                         text-phosphor-green transition-all"
            >
              <Upload size={18} />
              <span>IMPORT CARDS</span>
            </button>

            {/* Hidden file input */}
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleFileChange}
              className="hidden"
              aria-label="Import cards file"
            />

            {/* Import status message */}
            {importStatus && (
              <p
                className={`text-sm text-center ${
                  importStatus.includes('Failed')
                    ? 'text-red-400'
                    : 'text-phosphor-glow'
                }`}
              >
                {importStatus}
              </p>
            )}

            <p className="text-phosphor-dim text-xs">
              Export your cards to a JSON file for backup, or import from a previous export
            </p>
          </div>
        </section>

        {/* Account Section */}
        <section>
          <h3 className="text-phosphor-dim text-sm mb-3">
            {'>'} ACCOUNT
          </h3>
          <div className="border border-red-400/20 rounded-lg p-4">
            <button
              onClick={() => signOut()}
              className="w-full flex items-center justify-center gap-2 py-3 px-4
                         border border-red-400/40 rounded-lg
                         hover:border-red-400 hover:bg-red-400/10
                         text-red-400 transition-all cursor-pointer"
            >
              <LogOut size={18} />
              <span>SIGN OUT</span>
            </button>
          </div>
        </section>

        {/* Version info */}
        <div className="text-center text-phosphor-dim text-xs pt-4 border-t border-phosphor-dim/30">
          CARDEX TERMINAL v2.1.0
        </div>
      </div>
    </Modal>
  );
};
