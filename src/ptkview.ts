import {
  ViewPlugin,
  ViewUpdate,
  EditorView,
  Decoration,
  WidgetType,
  DecorationSet
} from "@codemirror/view";
import { RangeSetBuilder } from "@codemirror/state";


// 匹配语法：![[文件名.ptk#参数]]
const EMBED_REG = /!\[\[([^\]]+)\]\]/g;
// 自定义后缀
const TARGET_EXT = "ptk";

// 自定义预览 Widget（光标移走后展示）
class CustomEmbedWidget extends WidgetType {
  private readonly fullText: string;
  private readonly filePath: string;
  private readonly subPath: string;
  constructor(fullText: string, filePath: string, subPath: string) {
    super();
    this.fullText = fullText;
    this.filePath = filePath;
    this.subPath = subPath;
  }

  // 复用 DOM，提升性能
  eq(other: CustomEmbedWidget) {
    return this.fullText === other.fullText;
  }

  toDOM(): HTMLElement {
    const el = document.createElement("span");
    el.className = "custom-ptk-preview";
    // 自定义渲染逻辑，可根据 filePath / subPath 拓展
    el.style.display = "inline-block";
    // el.style.verticalAlign = "middle";
    el.style.whiteSpace = "nowrap";
    el.style.margin = "0px 0px";    
    el.innerHTML = `
      <span>會抓取數據庫的內文${this.filePath}参数:${this.subPath}</span>
    `;
    return el;
  }
}

class ToggleEmbedViewPlugin {
  decorations: DecorationSet;
  constructor(private view: EditorView) {
    this.decorations = this.buildDecorations();
  }

  update(update: ViewUpdate) {
    // 文档变更 / 光标选区变更 都重新计算装饰
    if (update.docChanged || update.selectionSet||update.viewportChanged) {
      this.decorations = this.buildDecorations();
    }
  }

  private buildDecorations(): DecorationSet {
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
      const widget = new CustomEmbedWidget(match[0], filePath, subPath);
      const deco = Decoration.replace({ widget, block:false });
      builder.add(to, to, deco);
    }

    return builder.finish();
  }
}

// 注册视图插件
export const EmbedPtk = ViewPlugin.fromClass(ToggleEmbedViewPlugin, {
  decorations: (inst) => inst.decorations
});