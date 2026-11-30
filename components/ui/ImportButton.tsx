"use client";

import { useState } from "react";
import { Upload } from "lucide-react";
import { useRouter } from "next/navigation";

export default function ImportButton() {
  const [isUploading, setIsUploading] = useState(false);
  const router = useRouter();

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("/api/import", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      
      if (res.ok) {
        alert(data.message);
        router.refresh(); // Rafraîchit la page pour voir les nouvelles données
      } else {
        alert(data.error || "Erreur d'importation");
      }
    } catch (error) {
      alert("Erreur réseau");
    } finally {
      setIsUploading(false);
      e.target.value = ""; // Reset l'input file
    }
  };

  return (
    <div>
      <input
        type="file"
        accept=".csv, .xlsx, .xls"
        onChange={handleFileUpload}
        className="hidden"
        id="file-upload"
        disabled={isUploading}
      />
      {/* On utilise un label stylisé au lieu du composant Button */}
      <label
        htmlFor="file-upload"
        className={`inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50 h-10 px-4 py-2 bg-green-600 text-white hover:bg-green-700 cursor-pointer ${
          isUploading ? "opacity-50 cursor-not-allowed" : ""
        }`}
      >
        <Upload className="mr-2 h-4 w-4" />
        {isUploading ? "Importation en cours..." : "Importer Excel / CSV"}
      </label>
    </div>
  );
}