import React, { useState, useCallback } from 'react';
import { Upload, X, Loader2, Image as ImageIcon } from 'lucide-react';
import { supabase } from '@/lib/customSupabaseClient';
import { cn } from '@/lib/utils';
import { useToast } from '@/components/ui/use-toast';

const CoverImageUpload = ({ imageUrl, onImageChange, folderPath }) => {
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const { toast } = useToast();

  const handleDrag = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  }, []);

  const uploadFile = async (file) => {
    setUploading(true);
    try {
      // Validate file type
      if (!file.type.startsWith('image/')) {
        throw new Error('ניתן להעלות קבצי תמונה בלבד');
      }

      // Validate file size (e.g., max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        throw new Error('גודל הקובץ חייב להיות קטן מ-5MB');
      }

      const fileExt = file.name.split('.').pop();
      const fileName = `cover_${Math.random().toString(36).substring(2)}_${Date.now()}.${fileExt}`;
      const filePath = `${folderPath}/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('apartment-images')
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const { data } = supabase.storage
        .from('apartment-images')
        .getPublicUrl(filePath);

      onImageChange(data.publicUrl);
      toast({
        title: "התמונה הועלתה בהצלחה",
        description: "תמונת החזית עודכנה",
      });
    } catch (error) {
      console.error('Error uploading file:', error);
      toast({
        variant: "destructive",
        title: "שגיאה בהעלאה",
        description: error.message || "אירעה שגיאה בעת העלאת התמונה",
      });
    } finally {
      setUploading(false);
      setDragActive(false);
    }
  };

  const handleDrop = useCallback(async (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    const files = Array.from(e.dataTransfer?.files || []);
    if (files.length > 0) {
      // Only process the first file
      await uploadFile(files[0]);
    }
  }, []);

  const handleFileSelect = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length > 0) {
      await uploadFile(files[0]);
    }
  };

  const handleRemove = () => {
    onImageChange('');
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="text-base font-semibold text-slate-900">
          תמונת חזית הדירה
          <span className="text-sm font-normal text-slate-500 block mt-0.5">
            תמונה זו תופיע ראשית בכרטיס הדירה באתר
          </span>
        </label>
        {imageUrl && (
          <button
            type="button"
            onClick={handleRemove}
            className="text-sm text-red-600 hover:text-red-700 hover:underline flex items-center gap-1"
          >
            <X className="w-4 h-4" />
            הסר תמונה
          </button>
        )}
      </div>

      {!imageUrl ? (
        <div 
          className={cn(
            "relative border-2 border-dashed rounded-lg p-6 transition-all text-center cursor-pointer group",
            dragActive ? "border-blue-500 bg-blue-50" : "border-slate-300 hover:border-slate-400 hover:bg-slate-50",
            uploading ? "opacity-50 pointer-events-none" : ""
          )}
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
          onClick={() => document.getElementById('cover-upload').click()}
        >
          <input
            id="cover-upload"
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleFileSelect}
          />
          
          <div className="flex flex-col items-center gap-2 text-slate-500">
            {uploading ? (
              <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
            ) : (
              <div className="p-3 bg-blue-50 rounded-full group-hover:bg-blue-100 transition-colors">
                <ImageIcon className="w-6 h-6 text-blue-600" />
              </div>
            )}
            <div className="text-sm font-medium">
              {uploading ? 'מעלה תמונה...' : 'לחץ להוספת תמונת חזית'}
            </div>
            <p className="text-xs text-slate-400">מומלץ: תמונה לרוחב באיכות גבוהה</p>
          </div>
        </div>
      ) : (
        <div className="relative aspect-video w-full md:w-2/3 bg-slate-100 rounded-lg overflow-hidden border border-slate-200 shadow-sm">
          <img 
            src={imageUrl} 
            alt="Cover preview" 
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-black/0 hover:bg-black/10 transition-colors flex items-center justify-center opacity-0 hover:opacity-100">
            <button
              type="button"
              onClick={() => document.getElementById('cover-upload').click()}
              className="bg-white/90 text-slate-700 px-4 py-2 rounded-full font-medium text-sm shadow-sm hover:bg-white"
            >
              החלף תמונה
            </button>
          </div>
          <input
            id="cover-upload"
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleFileSelect}
          />
        </div>
      )}
    </div>
  );
};

export default CoverImageUpload;