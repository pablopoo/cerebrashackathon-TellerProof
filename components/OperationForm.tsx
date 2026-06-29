"use client";

import { ChangeEvent, FormEvent, useState } from "react";
import { DEMO_OPERATION_INPUT } from "@/lib/mockBankData";
import { getSampleTemplate, SAMPLE_TEMPLATES } from "@/lib/sampleTemplates";
import type { AnalyzeOperationRequest, UploadedImage } from "@/lib/types";
import { ANALYZE_OPERATION_LIMITS } from "@/lib/validation";

interface OperationFormProps {
  disabled: boolean;
  onSubmit: (input: AnalyzeOperationRequest) => Promise<void>;
}

const blankInput: AnalyzeOperationRequest = {
  operation_type: "corporate_withdrawal",
  amount: 0,
  account_id: "",
  person_name: "",
  person_id: "",
  company_name: "",
  company_tax_id: "",
  purpose: "",
  teller_notes: "",
  document_text: "",
  images: []
};

export function OperationForm({ disabled, onSubmit }: OperationFormProps) {
  const [input, setInput] = useState<AnalyzeOperationRequest>(blankInput);
  const [fileNames, setFileNames] = useState<string[]>([]);
  const [fileError, setFileError] = useState<string | null>(null);
  const [selectedTemplate, setSelectedTemplate] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await onSubmit(input);
  }

  function update<K extends keyof AnalyzeOperationRequest>(key: K, value: AnalyzeOperationRequest[K]) {
    setInput((current) => ({
      ...current,
      [key]: value
    }));
  }

  function loadInput(nextInput: AnalyzeOperationRequest) {
    setInput(nextInput);
    setFileNames(nextInput.images?.map((image) => image.name) ?? []);
    setFileError(null);
  }

  function handleTemplateChange(templateId: string) {
    setSelectedTemplate(templateId);
    const template = getSampleTemplate(templateId);
    if (template) {
      loadInput(template.input);
    }
  }

  function loadDemoScenario() {
    const template = getSampleTemplate("corporate-supervisor-required");

    if (template) {
      setSelectedTemplate(template.id);
      loadInput(template.input);
      return;
    }

    loadInput({ ...DEMO_OPERATION_INPUT, images: [] });
    setSelectedTemplate("");
  }

  async function handleFiles(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    setFileError(null);
    const validation = validateSelectedFiles(files);

    if (validation) {
      event.currentTarget.value = "";
      setFileError(validation);
      return;
    }

    try {
      const images = await Promise.all(files.map(fileToImage));
      update("images", images);
      setFileNames(images.map((image) => image.name));
    } catch (error) {
      setFileError(error instanceof Error ? error.message : "Unable to read uploaded image");
    }
  }

  return (
    <section className="panel stack operation-form">
      <div className="panel-header">
        <h1 className="panel-title">TellerProof Express</h1>
        <p className="panel-subtitle">Real-time validation for high-speed bank teller operations</p>
      </div>

      <form className="panel-body operation-body" onSubmit={handleSubmit}>
        <div className="button-row full-span">
          <button
            className="button"
            type="button"
            disabled={disabled}
            onClick={loadDemoScenario}
          >
            Load Demo Scenario
          </button>
          <button
            className="button"
            type="button"
            disabled={disabled}
            onClick={() => {
              loadInput(blankInput);
              setSelectedTemplate("");
            }}
          >
            Clear
          </button>
        </div>

        <div className="field full-span">
          <label htmlFor="sample_template">Sample template</label>
          <select
            id="sample_template"
            className="select"
            value={selectedTemplate}
            disabled={disabled}
            onChange={(event) => handleTemplateChange(event.target.value)}
          >
            <option value="">Choose a fictional sample</option>
            {SAMPLE_TEMPLATES.map((template) => (
              <option key={template.id} value={template.id}>
                {template.label}
              </option>
            ))}
          </select>
          <p className="panel-subtitle">
            Templates fill every field and attach generated scanned document images.
          </p>
        </div>

        <div className="field">
          <label htmlFor="operation_type">Operation type</label>
          <select
            id="operation_type"
            className="select"
            value={input.operation_type}
            disabled={disabled}
            onChange={(event) => update("operation_type", event.target.value as AnalyzeOperationRequest["operation_type"])}
          >
            <option value="third_party_withdrawal">third_party_withdrawal</option>
            <option value="corporate_withdrawal">corporate_withdrawal</option>
            <option value="high_value_deposit">high_value_deposit</option>
          </select>
        </div>

        <div className="field">
          <label htmlFor="amount">Amount</label>
          <input
            id="amount"
            className="input"
            type="number"
            min="1"
            value={input.amount || ""}
            disabled={disabled}
            onChange={(event) => update("amount", Number(event.target.value))}
          />
        </div>

        <TextField label="Account ID" value={input.account_id} disabled={disabled} onChange={(value) => update("account_id", value)} />
        <TextField label="Person name" value={input.person_name ?? ""} disabled={disabled} onChange={(value) => update("person_name", value)} />
        <TextField label="Person ID" value={input.person_id ?? ""} disabled={disabled} onChange={(value) => update("person_id", value)} />
        <TextField label="Company name" value={input.company_name ?? ""} disabled={disabled} onChange={(value) => update("company_name", value)} />
        <TextField label="Company tax ID" value={input.company_tax_id ?? ""} disabled={disabled} onChange={(value) => update("company_tax_id", value)} />
        <TextField label="Purpose" value={input.purpose ?? ""} disabled={disabled} onChange={(value) => update("purpose", value)} />

        <div className="field compact-textarea">
          <label htmlFor="teller_notes">Teller notes</label>
          <textarea
            id="teller_notes"
            className="textarea"
            value={input.teller_notes ?? ""}
            disabled={disabled}
            onChange={(event) => update("teller_notes", event.target.value)}
          />
        </div>

        <div className="field compact-textarea">
          <label htmlFor="document_text">Synthetic document text</label>
          <textarea
            id="document_text"
            className="textarea"
            value={input.document_text ?? ""}
            disabled={disabled}
            onChange={(event) => update("document_text", event.target.value)}
          />
        </div>

        <div className="field full-span image-field">
          <label htmlFor="images">Document images</label>
          <input id="images" className="input" type="file" accept="image/*" multiple disabled={disabled} onChange={handleFiles} />
          {input.images?.some(imageSource) ? (
            <div className="image-preview-grid">
              {input.images.map((image) => {
                const src = imageSource(image);

                return src ? (
                  <figure className="image-preview" key={image.name}>
                    <img src={src} alt={image.name} />
                    <figcaption>{image.name}</figcaption>
                  </figure>
                ) : null;
              })}
            </div>
          ) : null}
          <p className="panel-subtitle">{fileNames.length ? fileNames.join(", ") : "No image selected. Synthetic text will be used."}</p>
          {fileError ? <div className="error-box">{fileError}</div> : null}
        </div>

        <button className="button primary full-span" type="submit" disabled={disabled}>
          Analyze Operation
        </button>
      </form>

      <div className="disclaimer">Demo only. Not a legal, compliance, or banking approval.</div>
    </section>
  );
}

function TextField({
  label,
  value,
  disabled,
  onChange
}: {
  label: string;
  value: string;
  disabled: boolean;
  onChange: (value: string) => void;
}) {
  const id = label.toLowerCase().replaceAll(" ", "_");
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input id={id} className="input" value={value} disabled={disabled} onChange={(event) => onChange(event.target.value)} />
    </div>
  );
}

function validateSelectedFiles(files: File[]): string | null {
  if (files.length > ANALYZE_OPERATION_LIMITS.maxImages) {
    return `Document images must include ${ANALYZE_OPERATION_LIMITS.maxImages} files or fewer`;
  }

  for (const file of files) {
    if (!file.type.startsWith("image/")) {
      return "Document images must be image files";
    }
    if (file.size > ANALYZE_OPERATION_LIMITS.maxImageBytes) {
      return `Each document image must be ${ANALYZE_OPERATION_LIMITS.maxImageBytes} bytes or smaller`;
    }
  }

  return null;
}

function fileToImage(file: File): Promise<UploadedImage> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error(`Unable to read ${file.name}`));
    reader.onload = () => {
      if (typeof reader.result !== "string") {
        reject(new Error(`Unable to read ${file.name}`));
        return;
      }
      resolve({
        name: file.name,
        dataUrl: reader.result
      });
    };
    reader.readAsDataURL(file);
  });
}

function imageSource(image: UploadedImage): string | undefined {
  return image.dataUrl ?? image.assetPath;
}
