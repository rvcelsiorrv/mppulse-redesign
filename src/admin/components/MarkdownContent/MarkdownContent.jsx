import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

const MarkdownContent = ({ content, className = "" }) => {
  return (
    <div
      className="prose prose-neutral max-w-none
    [&_table]:block [&_table]:overflow-x-auto
    [&_table]:text-[12px]
    [&_th]:border [&_td]:border [&_th]:bg-gray-50
    [&_th]:pl-6 [&_td]:px-6
    [&_td]:align-top
    [&_th]:font-semibold"
      components={{
        table: ({ node, ...props }) => (
          <div className="overflow-x-auto">
            <table {...props} />
          </div>
        ),
      }}
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ node, ...props }) => (
            <h1
              className="font-bold text-[24px] leading-[30px] text-[#1F2A44] mt-6 mb-4"
              {...props}
            />
          ),
          h2: ({ node, ...props }) => (
            <h2
              className="font-bold text-[18px] leading-[24px] text-[#1F2A44] mt-4 mb-3"
              {...props}
            />
          ),
          h3: ({ node, ...props }) => (
            <h3
              className="font-bold text-[16px] leading-[22px] text-[#1F2A44] mt-3 mb-2"
              {...props}
            />
          ),
          p: ({ node, ...props }) => (
            <p
              className="mb-4 text-[14px] leading-[20px] text-[#6C7A99]"
              {...props}
            />
          ),
          ul: ({ node, ...props }) => (
            <ul
              className="list-disc pl-6 space-y-2 mb-4 text-[14px] leading-[20px] text-[#6C7A99]"
              {...props}
            />
          ),
          ol: ({ node, ...props }) => (
            <ol
              className="list-decimal pl-6 space-y-2 mb-4 text-[14px] leading-[20px] text-[#6C7A99]"
              {...props}
            />
          ),
          li: ({ node, ...props }) => (
            <li
              className="text-[14px] leading-[20px] text-[#6C7A99]"
              {...props}
            />
          ),
          strong: ({ node, ...props }) => (
            <strong className="font-bold text-[#1F2A44]" {...props} />
          ),
          em: ({ node, ...props }) => <em className="italic" {...props} />,
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
};

export default MarkdownContent;
