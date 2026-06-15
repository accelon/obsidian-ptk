import {App,  Plugin,  Component,  TFile,MarkdownView} from "obsidian";
import {createEmbedPtkViewPlugin} from "./ptkview"
import {PtkCustomView} from "./ptkfileview";
import {ptkFetch} from "./ptkfetch"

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
    this.file = file;
    this.app = config.app;
    this.subpath = subpath;
  }
  async loadFile(){
  }
  override async onload() {
    const leaf = this.app.workspace.activeLeaf;
    const view = leaf?.view as MarkdownView;
    const isReadingView = view?.getState().mode === "preview";
    const isHoverPopover = this.containerEl.closest(".popover") !== null ;
  
    if (isHoverPopover) {
      this.containerEl.empty();
      this.containerEl.innerHTML = 
      `  <div class="my-custom-embed">
          <span class="embed-icon">📄</span>
          <span class="embed-name">${this.file.name} ${this.subpath}</span>
          <span class="embed-hint">（自定义文件预览!）</span>
        </div>
      `;
      return;
    }
    if (isReadingView) {
        this.containerEl.empty();
        const t=(await ptkFetch(this.app.vault,this.file.name,this.subpath.slice(1))).join('');
        this.containerEl.textContent=t;
   
      // 可选：恢复原生 class，保证原生样式正常生效
       //this.containerEl.classList.add("internal-embed", "file-embed");
        return;
    }
  }
}
export default class PtkPlugin extends Plugin {
  override async onload():Promise<void>  {
     const embedPlugin = createEmbedPtkViewPlugin(this.app);

     this.registerEditorExtension(embedPlugin);    
     this.registerExtensions(["ptk"], VIEW_TYPE_PTK);
    //  this.registerMarkdownPostProcessor(PtkPreview,-1)    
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