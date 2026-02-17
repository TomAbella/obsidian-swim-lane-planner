import { App, Modal, Setting, Notice, TFile } from "obsidian";
import {
  CardType,
  MaturityLevel,
  ConversionPreview,
  ConversionOptions,
  ConversionResult,
  ValidationResult,
} from "../../types";

// ============================================================
// Create Swim Lane Modal
// ============================================================

export class CreateSwimLaneModal extends Modal {
  private laneName = "";
  private onSubmit: (name: string) => void;

  constructor(app: App, onSubmit: (name: string) => void) {
    super(app);
    this.onSubmit = onSubmit;
  }

  onOpen() {
    const { contentEl } = this;
    contentEl.createEl("h2", { text: "Create Swim Lane" });

    new Setting(contentEl)
      .setName("Feature / System Name")
      .setDesc("This will be the label for the swim lane")
      .addText((text) =>
        text
          .setPlaceholder("e.g. Navigation System")
          .onChange((value) => {
            this.laneName = value;
          })
      );

    new Setting(contentEl)
      .addButton((btn) =>
        btn
          .setButtonText("Create")
          .setCta()
          .onClick(() => {
            if (!this.laneName.trim()) {
              new Notice("Please enter a name for the swim lane.");
              return;
            }
            this.close();
            this.onSubmit(this.laneName.trim());
          })
      )
      .addButton((btn) =>
        btn.setButtonText("Cancel").onClick(() => this.close())
      );
  }

  onClose() {
    this.contentEl.empty();
  }
}

// ============================================================
// Set Card Type Modal
// ============================================================

export class SetCardTypeModal extends Modal {
  private onSubmit: (type: CardType, maturity: MaturityLevel) => void;

  constructor(
    app: App,
    onSubmit: (type: CardType, maturity: MaturityLevel) => void
  ) {
    super(app);
    this.onSubmit = onSubmit;
  }

  onOpen() {
    const { contentEl } = this;
    contentEl.createEl("h2", { text: "Set Card Properties" });

    let selectedType: CardType = "feature";
    let selectedMaturity: MaturityLevel = "prototype";

    // Card type selection
    new Setting(contentEl).setName("Card Type").addDropdown((dd) => {
      dd.addOption("feature", "🔵 Feature");
      dd.addOption("risk", "🔴 Risk");
      dd.addOption("dependency", "🟣 Dependency");
      dd.addOption("question", "🟡 Question");
      dd.setValue("feature");
      dd.onChange((value) => {
        selectedType = value as CardType;
      });
    });

    // Maturity level selection
    new Setting(contentEl).setName("Maturity Level").addDropdown((dd) => {
      dd.addOption("prototype", "Prototype — technical validation");
      dd.addOption("mvp", "MVP — minimum shippable");
      dd.addOption("vision", "Vision — fully realized");
      dd.setValue("prototype");
      dd.onChange((value) => {
        selectedMaturity = value as MaturityLevel;
      });
    });

    new Setting(contentEl)
      .addButton((btn) =>
        btn
          .setButtonText("Set")
          .setCta()
          .onClick(() => {
            this.close();
            this.onSubmit(selectedType, selectedMaturity);
          })
      )
      .addButton((btn) =>
        btn.setButtonText("Cancel").onClick(() => this.close())
      );
  }

  onClose() {
    this.contentEl.empty();
  }
}

// ============================================================
// Add Dependency Modal
// ============================================================

export class AddDependencyModal extends Modal {
  private onSubmit: (noteName: string) => void;
  private existingNoteNames: string[];

  constructor(
    app: App,
    existingNoteNames: string[],
    onSubmit: (noteName: string) => void
  ) {
    super(app);
    this.existingNoteNames = existingNoteNames;
    this.onSubmit = onSubmit;
  }

  onOpen() {
    const { contentEl } = this;
    contentEl.createEl("h2", { text: "Add Dependency" });
    contentEl.createEl("p", {
      text: "Link to a card or note that this item depends on.",
      cls: "setting-item-description",
    });

    let value = "";

    if (this.existingNoteNames.length > 0) {
      // Show dropdown of known cards
      new Setting(contentEl)
        .setName("Select Existing Card")
        .addDropdown((dd) => {
          dd.addOption("", "— Select a card —");
          for (const name of this.existingNoteNames) {
            dd.addOption(name, name);
          }
          dd.onChange((v) => {
            value = v;
          });
        });

      contentEl.createEl("p", {
        text: "— or enter a note name manually —",
        cls: "setting-item-description",
      });
    }

    new Setting(contentEl)
      .setName("Note Name")
      .setDesc("Type the exact note name (without .md)")
      .addText((text) =>
        text
          .setPlaceholder("e.g. RES-Prototype-Fuel-Resource")
          .onChange((v) => {
            value = v;
          })
      );

    new Setting(contentEl)
      .addButton((btn) =>
        btn
          .setButtonText("Add Dependency")
          .setCta()
          .onClick(() => {
            if (!value.trim()) {
              new Notice("Please select or enter a dependency name.");
              return;
            }
            this.close();
            this.onSubmit(value.trim());
          })
      )
      .addButton((btn) =>
        btn.setButtonText("Cancel").onClick(() => this.close())
      );
  }

  onClose() {
    this.contentEl.empty();
  }
}

// ============================================================
// Conversion Preview Modal
// ============================================================

export class ConversionPreviewModal extends Modal {
  private preview: ConversionPreview;
  private validation: ValidationResult;
  private onConfirm: (options: ConversionOptions) => void;

  constructor(
    app: App,
    preview: ConversionPreview,
    validation: ValidationResult,
    onConfirm: (options: ConversionOptions) => void
  ) {
    super(app);
    this.preview = preview;
    this.validation = validation;
    this.onConfirm = onConfirm;
  }

  onOpen() {
    const { contentEl } = this;
    contentEl.createEl("h2", { text: "Convert Canvas to Notes" });

    // Validation warnings
    if (this.validation.warnings.length > 0) {
      const warnEl = contentEl.createDiv({ cls: "swim-lane-warnings" });
      warnEl.createEl("h4", {
        text: `⚠️ ${this.validation.warnings.length} Warning(s)`,
      });
      const ul = warnEl.createEl("ul");
      for (const w of this.validation.warnings) {
        ul.createEl("li", { text: w.message });
      }
    }

    // Summary
    const summaryEl = contentEl.createDiv({ cls: "swim-lane-summary" });
    summaryEl.createEl("h3", { text: "Summary" });

    const table = summaryEl.createEl("table");
    const addRow = (label: string, value: string) => {
      const tr = table.createEl("tr");
      tr.createEl("td", { text: label });
      tr.createEl("td", { text: value });
    };

    addRow("Canvas", this.preview.canvasName);
    addRow("Swim Lanes", String(this.preview.lanes.length));
    addRow("Total Cards", String(this.preview.totalCards));
    addRow("  Features", String(this.preview.featureCount));
    addRow("  Risks", String(this.preview.riskCount));
    addRow("  Dependencies", String(this.preview.dependencyCount));
    addRow("  Questions", String(this.preview.questionCount));
    addRow("Files to Create", String(this.preview.estimatedFiles));

    // Options
    let outputFolder = "Projects/";
    let createLaneNotes = true;
    let createCardNotes = true;
    let generateIndex = true;
    let updateCanvas = true;

    contentEl.createEl("h3", { text: "Options" });

    new Setting(contentEl)
      .setName("Output Folder")
      .setDesc("Where to create the notes")
      .addText((t) =>
        t
          .setPlaceholder("Projects/")
          .setValue(outputFolder)
          .onChange((v) => {
            outputFolder = v;
          })
      );

    new Setting(contentEl)
      .setName("Create Lane Overview Notes")
      .setDesc("One summary note per swim lane")
      .addToggle((t) =>
        t.setValue(createLaneNotes).onChange((v) => {
          createLaneNotes = v;
        })
      );

    new Setting(contentEl)
      .setName("Create Individual Card Notes")
      .setDesc("One detailed note per card")
      .addToggle((t) =>
        t.setValue(createCardNotes).onChange((v) => {
          createCardNotes = v;
        })
      );

    new Setting(contentEl)
      .setName("Generate Index")
      .setDesc("Create a master index of all generated notes")
      .addToggle((t) =>
        t.setValue(generateIndex).onChange((v) => {
          generateIndex = v;
        })
      );

    new Setting(contentEl)
      .setName("Update Canvas with Links")
      .setDesc("Add links from canvas cards to their generated notes")
      .addToggle((t) =>
        t.setValue(updateCanvas).onChange((v) => {
          updateCanvas = v;
        })
      );

    // Buttons
    new Setting(contentEl)
      .addButton((btn) =>
        btn
          .setButtonText("Convert")
          .setCta()
          .onClick(() => {
            this.close();
            this.onConfirm({
              outputFolder: outputFolder.trim() || "Projects/",
              createLaneNotes,
              createCardNotes,
              generateIndex,
              organizationStyle: "by-type",
              updateCanvasWithLinks: updateCanvas,
              preserveCanvas: true,
            });
          })
      )
      .addButton((btn) =>
        btn.setButtonText("Cancel").onClick(() => this.close())
      );
  }

  onClose() {
    this.contentEl.empty();
  }
}

// ============================================================
// Conversion Result Modal
// ============================================================

export class ConversionResultModal extends Modal {
  private result: ConversionResult;
  private outputFolder: string;

  constructor(app: App, result: ConversionResult) {
    super(app);
    this.result = result;
    this.outputFolder = result.outputFolder;
  }

  onOpen() {
    const { contentEl } = this;

    const hasErrors = this.result.errors.length > 0;
    contentEl.createEl("h2", {
      text: hasErrors ? "⚠️ Conversion Complete (with errors)" : "✅ Conversion Complete",
    });

    const table = contentEl.createEl("table");
    const addRow = (label: string, value: string) => {
      const tr = table.createEl("tr");
      tr.createEl("td", { text: label });
      tr.createEl("td", { text: value });
    };

    addRow("Lane notes created", String(this.result.lanesCreated));
    addRow("Card notes created", String(this.result.cardsCreated));
    addRow("Index created", this.result.indexCreated ? "Yes" : "No");
    addRow("Output folder", this.outputFolder);

    if (hasErrors) {
      contentEl.createEl("h4", { text: "Errors" });
      const ul = contentEl.createEl("ul");
      for (const err of this.result.errors) {
        ul.createEl("li", { text: `${err.source}: ${err.message}` });
      }
    }

    new Setting(contentEl).addButton((btn) =>
      btn
        .setButtonText("Close")
        .setCta()
        .onClick(() => this.close())
    );
  }

  onClose() {
    this.contentEl.empty();
  }
}
