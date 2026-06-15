import { MarkdownPostProcessorContext } from "obsidian";

export function PtkPreview(el: HTMLElement, ctx: MarkdownPostProcessorContext)  {
      // 1. 查找当前视图内所有 原生文件嵌入节点
      const embedNodes = el.querySelectorAll<HTMLSpanElement>(".internal-embed");
      
      embedNodes.forEach((embedSpan) => {
        const m=embedSpan.attributes.src?.value.match(/\.ptk/);
        if (m) {
          embedSpan.empty();

          const textSpan = document.createElement("span");
          textSpan.textContent = 'xyz';
          textSpan.style.color = "#2196F3";
          textSpan.style.fontWeight = "500";

          // 追加到原 span 中
          embedSpan.append(textSpan);                    
        }
      });

}

