import { App, PluginSettingTab, Setting } from "obsidian";
import SwimLanePlannerPlugin from "../main";
import { TemplateType } from "./types";
import { DEFAULT_SETTINGS } from "./settings";

export class SwimLanePlannerSettingTab extends PluginSettingTab {
  plugin: SwimLanePlannerPlugin;

  constructor(app: App, plugin: SwimLanePlannerPlugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();

    containerEl.createEl("h1", { text: "Swim Lane Planner" });

    // ---- General ----
    containerEl.createEl("h2", { text: "General" });

    new Setting(containerEl)
      .setName("Default Output Folder")
      .setDesc("Where notes will be created by default")
      .addText((text) =>
        text
          .setPlaceholder("Projects/")
          .setValue(this.plugin.settings.defaultOutputFolder)
          .onChange(async (value) => {
            this.plugin.settings.defaultOutputFolder = value;
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName("Auto-Open Index After Conversion")
      .addToggle((t) =>
        t
          .setValue(this.plugin.settings.autoOpenIndex)
          .onChange(async (v) => {
            this.plugin.settings.autoOpenIndex = v;
            await this.plugin.saveSettings();
          })
      );

    // ---- Note Naming ----
    containerEl.createEl("h2", { text: "Note Naming" });

    new Setting(containerEl)
      .setName("Lane Prefix Length")
      .setDesc("Number of characters from lane ID to use as prefix (e.g. 3 → NAV)")
      .addSlider((s) =>
        s
          .setLimits(2, 5, 1)
          .setValue(this.plugin.settings.prefixLength)
          .setDynamicTooltip()
          .onChange(async (v) => {
            this.plugin.settings.prefixLength = v;
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName("Include Maturity in Filename")
      .setDesc("e.g. NAV-MVP-Fuel-System vs NAV-Fuel-System")
      .addToggle((t) =>
        t
          .setValue(this.plugin.settings.includeMaturityInFilename)
          .onChange(async (v) => {
            this.plugin.settings.includeMaturityInFilename = v;
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName("Max Title Length")
      .setDesc("Maximum characters for the title slug in filenames")
      .addSlider((s) =>
        s
          .setLimits(20, 80, 5)
          .setValue(this.plugin.settings.titleMaxLength)
          .setDynamicTooltip()
          .onChange(async (v) => {
            this.plugin.settings.titleMaxLength = v;
            await this.plugin.saveSettings();
          })
      );

    // ---- Folder Structure ----
    containerEl.createEl("h2", { text: "Folder Structure" });

    new Setting(containerEl)
      .setName("Lane Notes Subfolder")
      .setDesc("Subfolder for lane overview notes (within output folder)")
      .addText((t) =>
        t
          .setValue(this.plugin.settings.laneNotesFolder)
          .onChange(async (v) => {
            this.plugin.settings.laneNotesFolder = v;
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName("Card Notes Subfolder")
      .setDesc("Subfolder for individual card notes")
      .addText((t) =>
        t
          .setValue(this.plugin.settings.cardNotesFolder)
          .onChange(async (v) => {
            this.plugin.settings.cardNotesFolder = v;
            await this.plugin.saveSettings();
          })
      );

    // ---- Card Colors ----
    containerEl.createEl("h2", { text: "Card Colors" });
    containerEl.createEl("p", {
      text: "Obsidian canvas color codes: 1=red, 2=orange, 3=yellow, 4=green, 5=cyan, 6=purple",
      cls: "setting-item-description",
    });

    new Setting(containerEl)
      .setName("Auto-Color Cards on Type Set")
      .addToggle((t) =>
        t
          .setValue(this.plugin.settings.autoColorCards)
          .onChange(async (v) => {
            this.plugin.settings.autoColorCards = v;
            await this.plugin.saveSettings();
          })
      );

    const colorNames: Array<[keyof typeof DEFAULT_SETTINGS.cardTypeColors, string]> = [
      ["feature", "Feature Color"],
      ["risk", "Risk Color"],
      ["dependency", "Dependency Color"],
      ["question", "Question Color"],
    ];

    for (const [key, label] of colorNames) {
      new Setting(containerEl)
        .setName(label)
        .setDesc("Obsidian color code (1-6)")
        .addDropdown((dd) => {
          dd.addOption("1", "1 — Red");
          dd.addOption("2", "2 — Orange");
          dd.addOption("3", "3 — Yellow");
          dd.addOption("4", "4 — Green");
          dd.addOption("5", "5 — Cyan");
          dd.addOption("6", "6 — Purple");
          dd.setValue(this.plugin.settings.cardTypeColors[key]);
          dd.onChange(async (v) => {
            this.plugin.settings.cardTypeColors[key] = v;
            await this.plugin.saveSettings();
          });
        });
    }

    // ---- Layout ----
    containerEl.createEl("h2", { text: "Swim Lane Layout" });

    new Setting(containerEl)
      .setName("Show Column Guides")
      .setDesc("Add Prototype / MVP / Vision labels inside new swim lanes")
      .addToggle((t) =>
        t
          .setValue(this.plugin.settings.showColumnGuides)
          .onChange(async (v) => {
            this.plugin.settings.showColumnGuides = v;
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName("Default Lane Width")
      .addSlider((s) =>
        s
          .setLimits(800, 2400, 100)
          .setValue(this.plugin.settings.defaultLaneWidth)
          .setDynamicTooltip()
          .onChange(async (v) => {
            this.plugin.settings.defaultLaneWidth = v;
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName("Default Lane Height")
      .addSlider((s) =>
        s
          .setLimits(300, 1000, 50)
          .setValue(this.plugin.settings.defaultLaneHeight)
          .setDynamicTooltip()
          .onChange(async (v) => {
            this.plugin.settings.defaultLaneHeight = v;
            await this.plugin.saveSettings();
          })
      );

    // ---- Validation ----
    containerEl.createEl("h2", { text: "Validation Warnings" });

    new Setting(containerEl)
      .setName("Warn: Cards Without Types")
      .addToggle((t) =>
        t
          .setValue(this.plugin.settings.warnCardsWithoutTypes)
          .onChange(async (v) => {
            this.plugin.settings.warnCardsWithoutTypes = v;
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName("Warn: Duplicate Note Names")
      .addToggle((t) =>
        t
          .setValue(this.plugin.settings.warnDuplicateNames)
          .onChange(async (v) => {
            this.plugin.settings.warnDuplicateNames = v;
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName("Warn: Broken Dependencies")
      .addToggle((t) =>
        t
          .setValue(this.plugin.settings.warnBrokenDependencies)
          .onChange(async (v) => {
            this.plugin.settings.warnBrokenDependencies = v;
            await this.plugin.saveSettings();
          })
      );

    // ---- Templates ----
    containerEl.createEl("h2", { text: "Templates" });
    containerEl.createEl("p", {
      text: "Customize the note templates. Use {{variable}} placeholders - see documentation for available variables.",
      cls: "setting-item-description",
    });

    const templateKeys: Array<[TemplateType, string]> = [
      ["lane-overview", "Lane Overview Note"],
      ["feature-card", "Feature Card"],
      ["risk-card", "Risk Card"],
      ["dependency-card", "Dependency Card"],
      ["question-card", "Question Card"],
      ["index", "Index / MOC"],
    ];

    for (const [key, label] of templateKeys) {
      new Setting(containerEl)
        .setName(label)
        .addButton((btn) =>
          btn.setButtonText("Edit").onClick(() => {
            // Open template editor modal
            const modal = new TemplateEditorModal(
              this.app,
              label,
              this.plugin.settings.templates[key],
              async (updated) => {
                this.plugin.settings.templates[key] = updated;
                await this.plugin.saveSettings();
              }
            );
            modal.open();
          })
        )
        .addButton((btn) =>
          btn.setButtonText("Reset").onClick(async () => {
            // Import defaults lazily to avoid circular dep
            const { DEFAULT_SETTINGS } = await import("./settings");
            this.plugin.settings.templates[key] =
              DEFAULT_SETTINGS.templates[key];
            await this.plugin.saveSettings();
          })
        );
    }
  }
}

// ============================================================
// Simple Template Editor Modal (inline)
// ============================================================

import { Modal } from "obsidian";

class TemplateEditorModal extends Modal {
  private label: string;
  private value: string;
  private onSave: (value: string) => void;

  constructor(
    app: App,
    label: string,
    value: string,
    onSave: (value: string) => void
  ) {
    super(app);
    this.label = label;
    this.value = value;
    this.onSave = onSave;
  }

  onOpen() {
    const { contentEl } = this;
    contentEl.createEl("h2", { text: `Edit Template: ${this.label}` });

    const textarea = contentEl.createEl("textarea", {
      cls: "swim-lane-template-editor",
    });
    textarea.value = this.value;
    textarea.rows = 20;
    textarea.style.width = "100%";
    textarea.style.fontFamily = "monospace";
    textarea.style.fontSize = "12px";

    const buttonRow = contentEl.createDiv({ cls: "swim-lane-button-row" });

    const saveBtn = buttonRow.createEl("button", { text: "Save" });
    saveBtn.classList.add("mod-cta");
    saveBtn.onclick = () => {
      this.onSave(textarea.value);
      this.close();
    };

    const cancelBtn = buttonRow.createEl("button", { text: "Cancel" });
    cancelBtn.onclick = () => this.close();
  }

  onClose() {
    this.contentEl.empty();
  }
}
