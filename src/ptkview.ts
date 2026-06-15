import {App,Vault} from "obsidian"
import {
  ViewPlugin,
  ViewUpdate,
  EditorView,
  Decoration,
  WidgetType,
  DecorationSet
} from "@codemirror/view";
import { RangeSetBuilder } from "@codemirror/state";
import { ptkFetch } from "ptkfetch";
const widgetDomMap = new WeakMap<HTMLElement, boolean>();

// 匹配语法：![[文件名.ptk#参数]]
const EMBED_REG = /!\[\[([^\]]+)\]\]/g;
// 自定义后缀
const TARGET_EXT = "ptk";

// 自定义预览 Widget（光标移走后展示）
class CustomEmbedWidget extends WidgetType {
  private readonly fullText: string;
  private readonly filePath: string;
  private readonly subPath: string;
  private readonly app: App;
  constructor(fullText: string, filePath: string, subPath: string, app:App) {
    super();
    this.fullText = fullText;
    this.filePath = filePath;
    this.subPath = subPath;
    this.app=app;
  }

  // 复用 DOM，提升性能
  eq(other: CustomEmbedWidget) {
    return this.fullText === other.fullText;
  }

  toDOM(): HTMLElement {
    const el = document.createElement("span");
    el.className = "custom-ptk-preview";
    console.log('todom')
    // 关键：同一容器只渲染一次真实内容
    if (widgetDomMap.has(el)) {
      
      // 第二次（layout pass）返回空容器，不渲染内容
      return el;
    }
    widgetDomMap.set(el, true);

    // 自定义渲染逻辑，可根据 filePath / subPath 拓展
    //el.style.display = "inline-block";
    // el.style.verticalAlign = "middle";
    // el.style.whiteSpace = "nowrap";
    //el.style.margin = "0px 0px";
    this.loadContentAsync(this.app,el,this.filePath,this.subPath);
    return el;
  }
  async loadContentAsync(app:App,el:HTMLElement,filePath:string,subPath:string){
    el.innerText =(await ptkFetch(app.vault, filePath,subPath)).join('')+'-EDITING';
  }
  destroy(dom:HTMLElement){
    dom.innerHTML = ""; // 彻底清空，防止切模式残留
    widgetDomMap.delete(dom); // 清除去重标记
    super.destroy(dom);
  }

}


// 注册视图插件
export function createEmbedPtkViewPlugin(app: App) {
  return ViewPlugin.fromClass(class {
    decorations: DecorationSet;
    private readonly app: App;
    constructor(private view: EditorView) {
      this.app = app;
      this.decorations = this.buildDecorations(this.app);
    }

    update(update: ViewUpdate) {
      // 文档变更 / 光标选区变更 都重新计算装饰
      if (update.docChanged || update.selectionSet||update.viewportChanged) {
        this.decorations = this.buildDecorations(this.app);
      }
    }

    private buildDecorations(app:App): DecorationSet {
      const builder = new RangeSetBuilder<Decoration>();
      const doc = this.view.state.doc;
      const sel = this.view.state.selection.main;
      const text = doc.toString();

      let match: RegExpExecArray | null;
      while ((match = EMBED_REG.exec(text)) !== null) {
        const from = match.index;
        const to = from + match[0].length;
        const content = match[1]||'';

        // 拆分 文件路径 + # 后面的参数
        const [filePath, ...rest] = content.split("#");
        const subPath = rest.join("#");
        // 判断是否为目标后缀 .ptk
        const ext = filePath.split(".").pop() ?? "";
        if (ext !== TARGET_EXT) continue;

        // 核心判断：光标是否在当前嵌入范围内
        const outside=sel.from < from || sel.to > to;
        //const cursorInRange = sel.from >= from && sel.to <= to;
        if (!outside) continue;
        
      //   console.log('render',sel.from>=from, sel.to<to, sel.from, sel.to,from,to)
        // 光标不在范围内：替换为自定义预览
        const widget = new CustomEmbedWidget(match[0], filePath, subPath,app);
        const deco = Decoration.replace({ widget});
        builder.add(to, to, deco);
      }

      return builder.finish();
    }
  },
  {
    decorations: (inst) => inst.decorations
  });

}
