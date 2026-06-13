import {
  App,
  Plugin,
  Component,
  TFile
} from "obsidian";
import {EmbedPtk} from "./ptkview"
import {PtkCustomView} from "./ptkfileview";
// import { PtkEmbed } from "./ptkembed";
const PTKEXT='ptk'
const VIEW_TYPE_PTK = "ptk-custom-view";

class CustomFileEmbed extends Component {
  containerEl: HTMLElement;
  app: App;
  file: TFile;
  subpath: string;

  constructor(config: any, file: TFile, subpath: string) {
    super();
    this.containerEl = config.containerEl;
    this.app = config.app;
    this.file = file;
    this.subpath = subpath;
  }
  async loadFile(){

  }
  override async onload() {
    // 这里写你要的自定义预览 UI

const isHoverPopover = this.containerEl.closest(".popover.hover-popover") !== null;

    if (!isHoverPopover) {
        // ========== 场景1：编辑器内 真嵌入 ![[]] ==========
        // 清空内容，不执行自定义渲染，使用 Obsidian 原生嵌入样式
        this.containerEl.empty();
        // 可选：恢复原生 class，保证原生样式正常生效
        this.containerEl.classList.add("internal-embed", "file-embed");
        return;
    }

    this.containerEl.empty();
    this.containerEl.innerHTML = 
    `  <div class="my-custom-embed">
         <span class="embed-icon">📄</span>
         <span class="embed-name">${this.file.name} ${this.subpath}</span>
         <span class="embed-hint">（自定义文件预览!!!）</span>
       </div>
     `;
  }

  override onunload() {
    this.containerEl.empty();
  }  
}
export default class PtkPlugin extends Plugin {
  override async onload():Promise<void>  {
    // 把 .ptk 注册为「文本/Markdown 视图」
    // 这样 Obsidian 会用内置编辑器打开
  //  const ext = createEmbedExtension(this.app);
     this.registerEditorExtension(EmbedPtk);
    
     this.registerExtensions(["ptk"], VIEW_TYPE_PTK);
    
     this.registerView(
      VIEW_TYPE_PTK,
      (leaf) => new PtkCustomView(leaf)
    );
 //無論在任何模式下都顯示
    this.app.embedRegistry.registerExtension(
        PTKEXT,
        (config: any, file: TFile, subpath: string) => {
           return new CustomFileEmbed(config, file, subpath);
         }
    );

    console.log("PTK plugin loaded: .ptk registered as text file!!");
  }

  async onunload() {
    this.app.embedRegistry.unregisterExtension(PTKEXT);
    console.log("PTK plugin unloaded");
  }
}