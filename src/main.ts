import {
  App,
  Editor,
  MarkdownView,
  Modal,
  Notice,
  Plugin,
  TFile,
  WorkspaceLeaf,
} from "obsidian";

import { SwimLanePlannerSettings, CanvasData } from "./types";
import { DEFAULT_SETTINGS } from "./settings";
import { SwimLanePlannerSettingTab } from "./settings-tab";
import { CanvasManager } from "./canvas/canvas-manager";
import { Converter } from "./conversion/converter";
import {
  CreateSwimLaneModal,
  SetCardTypeModal,
  AddDependencyModal,
  ConversionPreviewModal,
  ConversionResultModal,
} from "./ui/modals/modals";

export default class SwimLanePlannerPlugin extends Plugin {
  settings: SwimLanePlannerSettings;
  private canvasManager: CanvasManager;
  private converter: Converter;

  async onload() {
    await this.loadSettings();

    this.canvasManager = new CanvasManager(this.app, this.settings);
    this.converter = new Converter(this.app, this.settings);

    this.addSettingTab(new SwimLanePlannerSettingTab(this.app, this));

    this.registerCommands();

    console.log("Swim Lane Planner loaded");
  }

  onunload() {
    console.log("Swim Lane Planner unloaded");
  }

  // ============================================================
  // Settings
  // ============================================================

  async loadSettings() {
    this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
  }

  async saveSettings() {
    await this.saveData(this.settings);
    // Re-initialize managers with updated settings
    this.canvasManager = new CanvasManager(this.app, this.settings);
    this.converter = new Converter(this.app, this.settings);
  }

  // ============================================================
  // Command Registration
  // ============================================================

  private registerCommands() {
    // ---- Create Planning Canvas ----
    this.addCommand({
      id: "create-planning-canvas",
      name: "Create Planning Canvas",
      callback: () => this.cmdCreatePlanningCanvas(),
    });

    // ---- Create Swim Lane ----
    this.addCommand({
      id: "create-swim-lane",
      name: "Create Swim Lane",
      hotkeys: [{ modifiers: ["Mod"], key: "l" }],
      checkCallback: (checking) => {
        const canvasFile = this.getActiveCanvasFile();
        if (canvasFile) {
          if (!checking) this.cmdCreateSwimLane(canvasFile);
          return true;
        }
        return false;
      },
    });

    // ---- Set Card Type ----
    this.addCommand({
      id: "set-card-type",
      name: "Set Card Type",
      checkCallback: (checking) => {
        const canvasFile = this.getActiveCanvasFile();
        if (canvasFile) {
          if (!checking) this.cmdSetCardType(canvasFile);
          return true;
        }
        return false;
      },
    });

    // ---- Add Dependency ----
    this.addCommand({
      id: "add-dependency",
      name: "Add Dependency to Card",
      checkCallback: (checking) => {
        const canvasFile = this.getActiveCanvasFile();
        if (canvasFile) {
          if (!checking) this.cmdAddDependency(canvasFile);
          return true;
        }
        return false;
      },
    });

    // ---- Auto-Align Lanes ----
    this.addCommand({
      id: "auto-align-lanes",
      name: "Auto-Align Swim Lanes",
      checkCallback: (checking) => {
        const canvasFile = this.getActiveCanvasFile();
        if (canvasFile) {
          if (!checking) this.cmdAutoAlign(canvasFile);
          return true;
        }
        return false;
      },
    });

    // ---- Generate Note Names ----
    this.addCommand({
      id: "generate-note-names",
      name: "Generate Note Names for All Cards",
      checkCallback: (checking) => {
        const canvasFile = this.getActiveCanvasFile();
        if (canvasFile) {
          if (!checking) this.cmdGenerateNoteNames(canvasFile);
          return true;
        }
        return false;
      },
    });

    // ---- Validate Canvas ----
    this.addCommand({
      id: "validate-canvas",
      name: "Validate Canvas Data",
      checkCallback: (checking) => {
        const canvasFile = this.getActiveCanvasFile();
        if (canvasFile) {
          if (!checking) this.cmdValidateCanvas(canvasFile);
          return true;
        }
        return false;
      },
    });

    // ---- Convert Canvas to Notes ----
    this.addCommand({
      id: "convert-canvas-to-notes",
      name: "Convert Canvas to Notes",
      checkCallback: (checking) => {
        const canvasFile = this.getActiveCanvasFile();
        if (canvasFile) {
          if (!checking) this.cmdConvertCanvas(canvasFile);
          return true;
        }
        return false;
      },
    });
  }

  // ============================================================
  // Command Implementations
  // ============================================================

  private async cmdCreatePlanningCanvas() {
    const name = await this.promptText(
      "Enter canvas name:",
      "Planning Session"
    );
    if (!name) return;

    // Create canvas file in default output folder
    const folder = this.settings.defaultOutputFolder;
    await this.ensureFolder(folder);
    const path = `${folder}/${name}.canvas`;

    const initialData: CanvasData = {
      nodes: [],
      edges: [],
    };

    try {
      const file = await this.app.vault.create(
        path,
        JSON.stringify(initialData, null, 2)
      );
      await this.app.workspace.getLeaf().openFile(file);
      new Notice(`Created canvas: ${name}`);
    } catch (e) {
      new Notice(`Error creating canvas: ${e.message}`);
    }
  }

  private async cmdCreateSwimLane(canvasFile: TFile) {
    new CreateSwimLaneModal(this.app, async (laneName) => {
      try {
        const canvas = await this.canvasManager.readCanvas(canvasFile);
        this.canvasManager.createSwimLane(canvas, laneName);
        await this.canvasManager.writeCanvas(canvasFile, canvas);
        new Notice(`Created swim lane: ${laneName}`);
      } catch (e) {
        new Notice(`Error: ${e.message}`);
      }
    }).open();
  }

  private async cmdSetCardType(canvasFile: TFile) {
    // In a real Canvas plugin, we'd get the selected node ID from the canvas view.
    // For now, prompt for the node ID. (Future: hook into Canvas selection events)
    const nodeId = await this.promptText(
      "Enter the card ID to update:\n(Tip: right-click a card → Copy ID)",
      ""
    );
    if (!nodeId) return;

    new SetCardTypeModal(this.app, async (cardType, maturity) => {
      try {
        const canvas = await this.canvasManager.readCanvas(canvasFile);
        this.canvasManager.setCardType(canvas, nodeId, cardType);
        this.canvasManager.setMaturityLevel(canvas, nodeId, maturity);
        await this.canvasManager.writeCanvas(canvasFile, canvas);
        new Notice(`Card type set to: ${cardType} / ${maturity}`);
      } catch (e) {
        new Notice(`Error: ${e.message}`);
      }
    }).open();
  }

  private async cmdAddDependency(canvasFile: TFile) {
    const nodeId = await this.promptText(
      "Enter the card ID to add a dependency to:",
      ""
    );
    if (!nodeId) return;

    try {
      const canvas = await this.canvasManager.readCanvas(canvasFile);

      // Collect all existing note names for the picker
      const existingNames = canvas.nodes
        .filter((n) => n.type === "text" && n.swimLaneData?.noteName)
        .map((n) => (n as any).swimLaneData!.noteName as string)
        .filter(Boolean);

      new AddDependencyModal(
        this.app,
        existingNames,
        async (dependencyName) => {
          this.canvasManager.addDependency(canvas, nodeId, dependencyName);
          await this.canvasManager.writeCanvas(canvasFile, canvas);
          new Notice(`Dependency added: ${dependencyName}`);
        }
      ).open();
    } catch (e) {
      new Notice(`Error: ${e.message}`);
    }
  }

  private async cmdAutoAlign(canvasFile: TFile) {
    try {
      const canvas = await this.canvasManager.readCanvas(canvasFile);
      const lanes = this.canvasManager.getSwimLanes(canvas);

      if (lanes.length === 0) {
        new Notice("No swim lanes found. Create some swim lanes first.");
        return;
      }

      this.canvasManager.autoAlign(canvas);
      await this.canvasManager.writeCanvas(canvasFile, canvas);
      new Notice(`Auto-aligned ${lanes.length} swim lanes`);
    } catch (e) {
      new Notice(`Error: ${e.message}`);
    }
  }

  private async cmdGenerateNoteNames(canvasFile: TFile) {
    try {
      const canvas = await this.canvasManager.readCanvas(canvasFile);
      this.canvasManager.generateAllNoteNames(canvas);
      await this.canvasManager.writeCanvas(canvasFile, canvas);
      new Notice("Note names generated for all cards");
    } catch (e) {
      new Notice(`Error: ${e.message}`);
    }
  }

  private async cmdValidateCanvas(canvasFile: TFile) {
    try {
      const canvas = await this.canvasManager.readCanvas(canvasFile);
      const result = this.converter.validate(canvas);

      if (result.valid && result.warnings.length === 0) {
        new Notice("✅ Canvas is valid - no issues found");
        return;
      }

      const lines: string[] = [];
      if (result.errors.length > 0) {
        lines.push(`${result.errors.length} error(s):`);
        result.errors.forEach((e) => lines.push(`  ✗ ${e.message}`));
      }
      if (result.warnings.length > 0) {
        lines.push(`${result.warnings.length} warning(s):`);
        result.warnings.forEach((w) => lines.push(`  ⚠ ${w.message}`));
      }

      new Notice(lines.join("\n"), 10000);
    } catch (e) {
      new Notice(`Error: ${e.message}`);
    }
  }

  private async cmdConvertCanvas(canvasFile: TFile) {
    try {
      const canvas = await this.canvasManager.readCanvas(canvasFile);

      // Validate first
      const validation = this.converter.validate(canvas);
      if (!validation.valid) {
        new Notice(
          `Cannot convert: ${validation.errors.map((e) => e.message).join(", ")}`
        );
        return;
      }

      // Generate preview
      const preview = this.converter.generatePreview(canvas);

      // Show preview modal and wait for confirmation
      new ConversionPreviewModal(
        this.app,
        preview,
        validation,
        async (options) => {
          try {
            new Notice("Converting canvas to notes...");

            const result = await this.converter.convert(
              canvasFile,
              options,
              (msg) => console.log("[SwimLanePlanner]", msg)
            );

            new ConversionResultModal(this.app, result).open();

            // Open index if configured
            if (result.indexCreated && this.settings.autoOpenIndex) {
              const indexPath = `${options.outputFolder}/_Index.md`;
              const indexFile =
                this.app.vault.getAbstractFileByPath(indexPath);
              if (indexFile instanceof TFile) {
                await this.app.workspace.getLeaf().openFile(indexFile);
              }
            }
          } catch (e) {
            new Notice(`Conversion failed: ${e.message}`);
          }
        }
      ).open();
    } catch (e) {
      new Notice(`Error: ${e.message}`);
    }
  }

  // ============================================================
  // Helpers
  // ============================================================

  /**
   * Returns the currently active canvas file, or null
   */
  private getActiveCanvasFile(): TFile | null {
    const activeFile = this.app.workspace.getActiveFile();
    if (activeFile?.extension === "canvas") {
      return activeFile;
    }
    return null;
  }

  /**
   * Simple text prompt using a modal
   */
  private promptText(message: string, placeholder: string): Promise<string> {
    return new Promise((resolve) => {
      const modal = new SimplePromptModal(
        this.app,
        message,
        placeholder,
        resolve
      );
      modal.open();
    });
  }

  /**
   * Ensures a folder path exists
   */
  private async ensureFolder(path: string): Promise<void> {
    if (!this.app.vault.getAbstractFileByPath(path)) {
      await this.app.vault.createFolder(path);
    }
  }
}

// ============================================================
// Simple Prompt Modal
// ============================================================

class SimplePromptModal extends Modal {
  private message: string;
  private placeholder: string;
  private onSubmit: (value: string) => void;

  constructor(
    app: App,
    message: string,
    placeholder: string,
    onSubmit: (value: string) => void
  ) {
    super(app);
    this.message = message;
    this.placeholder = placeholder;
    this.onSubmit = onSubmit;
  }

  onOpen() {
    const { contentEl } = this;
    contentEl.createEl("p", { text: this.message });

    let value = "";

    const input = contentEl.createEl("input", {
      type: "text",
      placeholder: this.placeholder,
    });
    input.style.width = "100%";
    input.addEventListener("input", (e) => {
      value = (e.target as HTMLInputElement).value;
    });
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        this.close();
        this.onSubmit(value);
      }
      if (e.key === "Escape") {
        this.close();
        this.onSubmit("");
      }
    });

    const buttonRow = contentEl.createDiv();
    buttonRow.style.marginTop = "12px";
    buttonRow.style.display = "flex";
    buttonRow.style.gap = "8px";

    const okBtn = buttonRow.createEl("button", { text: "OK" });
    okBtn.classList.add("mod-cta");
    okBtn.onclick = () => {
      this.close();
      this.onSubmit(value);
    };

    const cancelBtn = buttonRow.createEl("button", { text: "Cancel" });
    cancelBtn.onclick = () => {
      this.close();
      this.onSubmit("");
    };

    // Focus input
    setTimeout(() => input.focus(), 50);
  }

  onClose() {
    this.contentEl.empty();
  }
}
