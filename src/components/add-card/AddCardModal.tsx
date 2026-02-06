import React, { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ArrowLeft, Camera, Keyboard } from 'lucide-react';
import { CameraScanner } from './CameraScanner';
import { ManualEntry } from './ManualEntry';
import { IconPicker } from './IconPicker';
import { ColorPicker } from './ColorPicker';
import { CardIcon } from '../cards/CardIcon';
import type { CodeFormat, LoyaltyCard } from '../../types';
import { isLightColor } from '../../utils/color';

type Step = 'method' | 'code' | 'details' | 'preview';
type EntryMethod = 'scan' | 'manual';

const STEPS: Step[] = ['method', 'code', 'details', 'preview'];

interface AddCardModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (cardData: Omit<LoyaltyCard, '_id' | 'lastUsed' | 'createdAt' | 'usageCount'>) => void;
}

interface CardFormData {
  code: string;
  codeFormat: CodeFormat;
  name: string;
  icon: string;
  color: string;
  isFavorite: boolean;
}

const INITIAL_FORM_DATA: CardFormData = {
  code: '',
  codeFormat: 'CODE128',
  name: '',
  icon: '🏷️',
  color: '#00ff41',
  isFavorite: false,
};

export const AddCardModal: React.FC<AddCardModalProps> = ({ open, onClose, onSave }) => {
  const [step, setStep] = useState<Step>('method');
  const [method, setMethod] = useState<EntryMethod | null>(null);
  const [formData, setFormData] = useState<CardFormData>(INITIAL_FORM_DATA);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const resetModal = useCallback(() => {
    setStep('method');
    setMethod(null);
    setFormData(INITIAL_FORM_DATA);
    setCameraError(null);
  }, []);

  const handleClose = () => {
    resetModal();
    onClose();
  };

  const handleMethodSelect = (selectedMethod: EntryMethod) => {
    setMethod(selectedMethod);
    setStep('code');
  };

  const handleCodeSubmit = (code: string, format: CodeFormat) => {
    setFormData((prev) => ({ ...prev, code, codeFormat: format }));
    setStep('details');
  };

  const handleDetailsSubmit = () => {
    if (!formData.name.trim()) {
      return;
    }
    setStep('preview');
  };

  const handleSave = () => {
    onSave({
      code: formData.code,
      codeFormat: formData.codeFormat,
      name: formData.name,
      icon: formData.icon,
      color: formData.color,
      isFavorite: formData.isFavorite,
    });
    handleClose();
  };

  const handleBack = () => {
    switch (step) {
      case 'code':
        setStep('method');
        setMethod(null);
        setCameraError(null);
        break;
      case 'details':
        setStep('code');
        break;
      case 'preview':
        setStep('details');
        break;
    }
  };

  const handleCameraError = (error: string) => {
    setCameraError(error);
  };

  const handleCameraCancel = () => {
    // Switch to manual entry
    setMethod('manual');
    setCameraError(null);
  };

  if (!open) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={handleClose}
        className="fixed inset-0 z-50 bg-phosphor-dark/95 flex items-center justify-center p-4 overflow-y-auto"
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.9, opacity: 0, y: 20 }}
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-md max-h-[calc(100dvh-4rem)] border-2 border-phosphor-green rounded-lg bg-phosphor-dark relative my-8 flex flex-col"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-phosphor-dim">
            <div className="flex items-center gap-3">
              {step !== 'method' && (
                <motion.button
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  onClick={handleBack}
                  className="text-phosphor-dim hover:text-phosphor-green transition-colors"
                >
                  <ArrowLeft size={20} />
                </motion.button>
              )}
              <h2 className="text-xl text-phosphor-glow font-vt323">
                {step === 'method' && 'ADD_NEW_CARD'}
                {step === 'code' && 'ENTER_CODE'}
                {step === 'details' && 'CARD_DETAILS'}
                {step === 'preview' && 'PREVIEW'}
              </h2>
            </div>
            <button
              onClick={handleClose}
              className="text-phosphor-dim hover:text-phosphor-green transition-colors"
            >
              <X size={24} />
            </button>
          </div>

          {/* Step indicator */}
          <div className="flex items-center justify-center gap-2 p-3 border-b border-phosphor-dim/30">
            {STEPS.map((s, i) => (
              <React.Fragment key={s}>
                <div
                  className={`w-3 h-3 rounded-full transition-colors ${
                    s === step
                      ? 'bg-phosphor-glow'
                      : i < STEPS.indexOf(step)
                      ? 'bg-phosphor-green'
                      : 'bg-phosphor-dim/30'
                  }`}
                />
                {i < 3 && (
                  <div
                    className={`w-8 h-0.5 ${
                      i < STEPS.indexOf(step)
                        ? 'bg-phosphor-green'
                        : 'bg-phosphor-dim/30'
                    }`}
                  />
                )}
              </React.Fragment>
            ))}
          </div>

          {/* Content */}
          <div className="p-6 overflow-y-auto flex-1 min-h-0">
            <AnimatePresence mode="wait">
              {step === 'method' && (
                <MethodStep
                  key="method"
                  onSelectMethod={handleMethodSelect}
                />
              )}

              {step === 'code' && method === 'scan' && (
                <motion.div
                  key="scan"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                >
                  <CameraScanner
                    onScan={handleCodeSubmit}
                    onError={handleCameraError}
                    onCancel={handleCameraCancel}
                  />
                  {cameraError && (
                    <div className="mt-4 p-3 border border-red-500/50 rounded bg-red-500/10 text-red-400 text-sm">
                      {cameraError}
                    </div>
                  )}
                </motion.div>
              )}

              {step === 'code' && method === 'manual' && (
                <motion.div
                  key="manual"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                >
                  <ManualEntry
                    onSubmit={handleCodeSubmit}
                    initialCode={formData.code}
                    initialFormat={formData.codeFormat}
                  />
                </motion.div>
              )}

              {step === 'details' && (
                <DetailsStep
                  key="details"
                  formData={formData}
                  setFormData={setFormData}
                  onSubmit={handleDetailsSubmit}
                />
              )}

              {step === 'preview' && (
                <PreviewStep
                  key="preview"
                  formData={formData}
                  onSave={handleSave}
                />
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

// Method Selection Step
const MethodStep: React.FC<{
  onSelectMethod: (method: EntryMethod) => void;
}> = ({ onSelectMethod }) => {
  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="space-y-4"
    >
      <div className="text-phosphor-dim text-sm mb-4">
        {'>'} CHOOSE_INPUT_METHOD
      </div>

      <div className="space-y-3">
        <motion.button
          onClick={() => onSelectMethod('scan')}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          className="w-full p-4 border-2 border-phosphor-green rounded-lg
                     hover:bg-phosphor-dim/20 transition-colors text-left flex items-center gap-4"
        >
          <Camera className="text-phosphor-glow" size={28} />
          <div>
            <div className="text-phosphor-glow text-lg font-vt323">SCAN_WITH_CAMERA</div>
            <div className="text-phosphor-dim text-sm">Point camera at barcode or QR code</div>
          </div>
        </motion.button>

        <motion.button
          onClick={() => onSelectMethod('manual')}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          className="w-full p-4 border border-phosphor-dim rounded-lg
                     hover:border-phosphor-green hover:bg-phosphor-dim/20
                     transition-colors text-left flex items-center gap-4"
        >
          <Keyboard className="text-phosphor-dim" size={28} />
          <div>
            <div className="text-phosphor-green text-lg font-vt323">ENTER_MANUALLY</div>
            <div className="text-phosphor-dim text-sm">Type the code value directly</div>
          </div>
        </motion.button>
      </div>
    </motion.div>
  );
};

// Card Details Step
const DetailsStep: React.FC<{
  formData: CardFormData;
  setFormData: React.Dispatch<React.SetStateAction<CardFormData>>;
  onSubmit: () => void;
}> = ({ formData, setFormData, onSubmit }) => {
  const [activeTab, setActiveTab] = useState<'info' | 'icon' | 'color'>('info');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit();
  };

  return (
    <motion.form
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      onSubmit={handleSubmit}
      className="space-y-6"
    >
      {/* Tab navigation */}
      <div className="flex border-b border-phosphor-dim">
        {(['info', 'icon', 'color'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={`flex-1 py-2 text-sm font-vt323 transition-colors border-b-2 -mb-px ${
              activeTab === tab
                ? 'text-phosphor-glow border-phosphor-glow'
                : 'text-phosphor-dim border-transparent hover:text-phosphor-green'
            }`}
          >
            {tab.toUpperCase()}
          </button>
        ))}
      </div>

      {/* Info tab */}
      {activeTab === 'info' && (
        <div className="space-y-4">
          <div>
            <label className="text-phosphor-green text-sm">CARD_NAME *</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
              placeholder="e.g., Starbucks Rewards"
              required
              className="w-full mt-1 bg-phosphor-dark border-2 border-phosphor-dim rounded-lg px-4 py-3
                         text-phosphor-green placeholder-phosphor-dim/50 font-vt323 text-lg
                         focus:border-phosphor-green focus:outline-none"
            />
          </div>

          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={formData.isFavorite}
              onChange={(e) => setFormData((prev) => ({ ...prev, isFavorite: e.target.checked }))}
              className="w-5 h-5 accent-phosphor-green"
            />
            <span className="text-phosphor-green">ADD_TO_FAVORITES</span>
          </label>
        </div>
      )}

      {/* Icon tab */}
      {activeTab === 'icon' && (
        <IconPicker
          value={formData.icon}
          onChange={(icon) => setFormData((prev) => ({ ...prev, icon }))}
        />
      )}

      {/* Color tab */}
      {activeTab === 'color' && (
        <ColorPicker
          value={formData.color}
          onChange={(color) => setFormData((prev) => ({ ...prev, color }))}
        />
      )}

      {/* Preview mini */}
      <div className="flex items-center gap-3 p-3 border border-phosphor-dim/30 rounded-lg">
        <div
          className="w-12 h-12 rounded-lg flex items-center justify-center"
          style={{ backgroundColor: formData.color }}
        >
          <CardIcon icon={formData.icon} size="sm" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-phosphor-green truncate">
            {formData.name || 'Card Name'}
          </div>
          <div className="text-phosphor-dim text-sm">
            {formData.codeFormat} // {formData.code.slice(0, 10)}...
          </div>
        </div>
      </div>

      {/* Submit button */}
      <motion.button
        type="submit"
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        disabled={!formData.name.trim()}
        className={`w-full py-4 rounded-lg border-2 font-vt323 text-xl transition-all ${
          formData.name.trim()
            ? 'border-phosphor-glow bg-phosphor-green text-phosphor-dark hover:bg-phosphor-glow'
            : 'border-phosphor-dim/30 bg-phosphor-dim/10 text-phosphor-dim cursor-not-allowed'
        }`}
      >
        {'>'} PREVIEW_CARD
      </motion.button>
    </motion.form>
  );
};

// Preview Step
const PreviewStep: React.FC<{
  formData: CardFormData;
  onSave: () => void;
}> = ({ formData, onSave }) => {
  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="space-y-6"
    >
      <div className="text-phosphor-dim text-sm">
        {'>'} REVIEW_AND_SAVE
      </div>

      {/* Card Preview */}
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="border-2 border-phosphor-green rounded-lg overflow-hidden"
      >
        {/* Card header with color */}
        <div
          className="p-4 flex items-center gap-4"
          style={{ backgroundColor: formData.color }}
        >
          <CardIcon icon={formData.icon} size="lg" />
          <div>
            <div className="text-xl font-vt323" style={{ color: isLightColor(formData.color) ? '#000' : '#fff' }}>
              {formData.name}
            </div>
          </div>
        </div>

        {/* Code display */}
        <div className="p-4 bg-phosphor-dark/90">
          <div className="text-center">
            <div className="text-phosphor-dim text-xs mb-2">
              {formData.codeFormat}
            </div>
            <div className="p-4 bg-white rounded-lg inline-block">
              <div className="text-black font-mono text-lg tracking-wider">
                {formData.code}
              </div>
            </div>
          </div>
        </div>

        {/* Details */}
        <div className="p-4 border-t border-phosphor-dim/30 space-y-2 text-sm">
          {formData.isFavorite && (
            <div className="text-phosphor-glow">
              * MARKED_AS_FAVORITE
            </div>
          )}
        </div>
      </motion.div>

      {/* Save button */}
      <motion.button
        onClick={onSave}
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        className="w-full py-4 rounded-lg border-2 border-phosphor-glow
                   bg-phosphor-green text-phosphor-dark hover:bg-phosphor-glow
                   font-vt323 text-xl transition-all"
      >
        {'>'} SAVE_CARD
      </motion.button>

      <div className="text-center text-phosphor-dim text-sm">
        {'>'} CARD_WILL_BE_ADDED_TO_YOUR_WALLET
      </div>
    </motion.div>
  );
};
