import React from "react";
import { CursorTooltip } from "../CursorTooltip";

export const BigCardItemsCardMobile = ({
  cardStates = [false, false, false, false],
  cards = [],
  cardEditors = [],
  isAdmin,
}) => {
  return (
    <div className="hidden max-[768px]:flex min-[360px]:flex-col min-[1600px]:flex-row gap-2 min-[768px]:gap-[10px] min-[1600px]:gap-0 items-center mt-[19px] min-[768px]:mt-[29px] min-[1600px]:mt-[16px]">
      <CursorTooltip>
        <div
          className={`mr-[26px] relative flex flex-col gap-[6px] min-[768px]:gap-2 min-[1600px]:gap-[10px] bg-[#49BCFF] p-[16.86px] min-[768px]:p-[22px] min-[1600px]:p-[26px] rounded-[12.89px] w-[230px] min-[768px]:w-[313px] min-[1600px]:w-[360px] text-white transition-all duration-500 hover:scale-105 hover:shadow-lg ${
            cardStates[0]
              ? "opacity-100 translate-y-0 scale-100"
              : "opacity-0 translate-y-4 scale-95"
          }`}
        >
          {/* Градиентная тень */}
          <div className="w-[calc(100%-60px)] left-1/2 -translate-x-1/2 absolute inset-0 bg-[#49BCFF] blur-xl rounded-[17.57px] translate-y-2 opacity-60 -z-10"></div>
          <div className="flex items-center gap-[5.66px] pl-2">
            <svg
              width="21"
              height="21"
              viewBox="0 0 32 32"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M15.9996 0C7.17758 0 0 7.17721 0 15.9996C0 24.8221 7.17721 31.9996 15.9996 31.9996C24.8224 31.9996 32 24.8224 32 15.9996C32 7.17758 24.8224 0 15.9996 0ZM15.9996 29.7703C8.40666 29.7703 2.22929 23.593 2.22929 15.9996C2.22929 8.56234 8.15698 2.48752 15.5352 2.24118V15.9996C15.5352 16.2096 15.676 16.3938 15.8789 16.4481C15.919 16.4589 15.9595 16.4641 15.9996 16.4641C16.1624 16.4641 16.3169 16.3786 16.4016 16.2326L23.3009 4.33226C27.1829 6.77036 29.7707 11.0874 29.7707 15.9996C29.7707 23.593 23.593 29.7703 15.9996 29.7703Z"
                fill="#49BCFF"
              />
              <path
                d="M15.9996 0C7.17758 0 0 7.17721 0 15.9996C0 24.8221 7.17721 31.9996 15.9996 31.9996C24.8224 31.9996 32 24.8224 32 15.9996C32 7.17758 24.8224 0 15.9996 0ZM15.9996 29.7703C8.40666 29.7703 2.22929 23.593 2.22929 15.9996C2.22929 8.56234 8.15698 2.48752 15.5352 2.24118V15.9996C15.5352 16.2096 15.676 16.3938 15.8789 16.4481C15.919 16.4589 15.9595 16.4641 15.9996 16.4641C16.1624 16.4641 16.3169 16.3786 16.4016 16.2326L23.3009 4.33226C27.1829 6.77036 29.7707 11.0874 29.7707 15.9996C29.7707 23.593 23.593 29.7703 15.9996 29.7703Z"
                fill="white"
              />
            </svg>

            <p className="text-[21px] min-[768px]:text-[28.55px] min-[1600px]:text-[32.83px] font-bold leading-[115%]">
              <span
                dangerouslySetInnerHTML={{ __html: cards[1]?.title || "" }}
              />
            </p>
          </div>
          <hr />
          <div>
            <p className="text-[11px] min-[768px]:text-[14.78px] min-[1600px]:text-[17px] font-semibold leading-[115%] tracking-[-0.3px]">
              {isAdmin && cardEditors[1]?.title ? (
                <EditorContent editor={cardEditors[1].text} />
              ) : (
                <span
                  dangerouslySetInnerHTML={{ __html: cards[1]?.text || "" }}
                />
              )}
            </p>
          </div>
          <div className="z-10 rounded-[100px] h-[62px] w-[4px] bg-[#d2dbff] absolute top-1/2 -translate-y-1/2 -left-[2px]"></div>
          <div className="z-10 rounded-[100px] h-[62px] w-[4px] bg-[#d2dbff] absolute top-1/2 -translate-y-1/2 -right-[2px]"></div>
        </div>
      </CursorTooltip>
      <div className="min-[768px]:mr-[104px] min-[1600px]:mr-0 flex gap-2 min-[1600px]:gap-0">
        <CursorTooltip>
          <div
            className={`relative flex flex-col gap-[6px] min-[768px]:gap-2 min-[1600px]:gap-[10px] bg-[#4C3AFF] p-[16.86px] min-[768px]:p-[22px] min-[1600px]:p-[26px] rounded-[12.89px] w-[154.45px] min-[768px]:w-[210px] min-[1600px]:w-[241px] text-white transition-all duration-500 hover:scale-105 hover:shadow-lg ${
              cardStates[1]
                ? "opacity-100 translate-y-0 scale-100"
                : "opacity-0 translate-y-4 scale-95"
            }`}
          >
            {/* Градиентная тень */}
            <div className="w-[calc(100%-60px)] left-1/2 -translate-x-1/2 absolute inset-0 bg-[#4C3AFF] blur-xl rounded-[17.57px] translate-y-2 opacity-60 -z-10"></div>
            <div className="flex items-center gap-[5.66px] pl-2">
              <svg
                width="21"
                height="21"
                viewBox="0 0 32 32"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M15.9996 0C7.17758 0 0 7.17721 0 15.9996C0 24.8221 7.17721 31.9996 15.9996 31.9996C24.8224 31.9996 32 24.8224 32 15.9996C32 7.17758 24.8224 0 15.9996 0ZM15.9996 29.7703C8.40666 29.7703 2.22929 23.593 2.22929 15.9996C2.22929 8.56234 8.15698 2.48752 15.5352 2.24118V15.9996C15.5352 16.2096 15.676 16.3938 15.8789 16.4481C15.919 16.4589 15.9595 16.4641 15.9996 16.4641C16.1624 16.4641 16.3169 16.3786 16.4016 16.2326L23.3009 4.33226C27.1829 6.77036 29.7707 11.0874 29.7707 15.9996C29.7707 23.593 23.593 29.7703 15.9996 29.7703Z"
                  fill="#4C42FF"
                />
                <path
                  d="M15.9996 0C7.17758 0 0 7.17721 0 15.9996C0 24.8221 7.17721 31.9996 15.9996 31.9996C24.8224 31.9996 32 24.8224 32 15.9996C32 7.17758 24.8224 0 15.9996 0ZM15.9996 29.7703C8.40666 29.7703 2.22929 23.593 2.22929 15.9996C2.22929 8.56234 8.15698 2.48752 15.5352 2.24118V15.9996C15.5352 16.2096 15.676 16.3938 15.8789 16.4481C15.919 16.4589 15.9595 16.4641 15.9996 16.4641C16.1624 16.4641 16.3169 16.3786 16.4016 16.2326L23.3009 4.33226C27.1829 6.77036 29.7707 11.0874 29.7707 15.9996C29.7707 23.593 23.593 29.7703 15.9996 29.7703Z"
                  fill="white"
                />
              </svg>

              <p className="text-[21px] min-[768px]:text-[28.55px] min-[1600px]:text-[32.83px] font-bold leading-[115%]">
                {isAdmin && cardEditors[0]?.title ? (
                  <EditorContent editor={cardEditors[0].title} />
                ) : (
                  <span
                    dangerouslySetInnerHTML={{ __html: cards[0]?.title || "" }}
                  />
                )}
              </p>
            </div>
            <hr />
            <div>
              <p className="text-[11px] min-[768px]:text-[14.78px] min-[1600px]:text-[17px] font-semibold leading-[115%] tracking-[-0.3px]">
                {isAdmin && cardEditors[0]?.text ? (
                  <EditorContent editor={cardEditors[0].text} />
                ) : (
                  <span
                    dangerouslySetInnerHTML={{ __html: cards[0]?.text || "" }}
                  />
                )}
              </p>
            </div>
            <div className="rounded-[100px] h-[62px] w-[4px] bg-[#d2dbff] absolute top-1/2 -translate-y-1/2 -left-[2px]"></div>
            <div className="z-10 rounded-[100px] h-[62px] w-[4px] bg-[#d2dbff] absolute top-1/2 -translate-y-1/2 -right-[2px]"></div>
          </div>
        </CursorTooltip>
        <CursorTooltip>
          <div
            className={`relative flex flex-col gap-[6px] min-[768px]:gap-2 min-[1600px]:gap-[10px] bg-[#4C3AFF] p-[16.86px] min-[768px]:p-[22px] min-[1600px]:p-[26px] rounded-[12.89px] w-[154.45px] min-[768px]:w-[210px] min-[1600px]:w-[241px] text-white transition-all duration-500 hover:scale-105 hover:shadow-lg ${
              cardStates[2]
                ? "opacity-100 translate-y-0 scale-100"
                : "opacity-0 translate-y-4 scale-95"
            }`}
          >
            {/* Градиентная тень */}
            <div className="w-[calc(100%-60px)] left-1/2 -translate-x-1/2 absolute inset-0 bg-[#4C3AFF] blur-xl rounded-[17.57px] translate-y-2 opacity-60 -z-10"></div>
            <div className="flex items-center gap-[5.66px] pl-2">
              <svg
                width="21"
                height="21"
                viewBox="0 0 32 32"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M15.9996 0C7.17758 0 0 7.17721 0 15.9996C0 24.8221 7.17721 31.9996 15.9996 31.9996C24.8224 31.9996 32 24.8224 32 15.9996C32 7.17758 24.8224 0 15.9996 0ZM15.9996 29.7703C8.40666 29.7703 2.22929 23.593 2.22929 15.9996C2.22929 8.56234 8.15698 2.48752 15.5352 2.24118V15.9996C15.5352 16.2096 15.676 16.3938 15.8789 16.4481C15.919 16.4589 15.9595 16.4641 15.9996 16.4641C16.1624 16.4641 16.3169 16.3786 16.4016 16.2326L23.3009 4.33226C27.1829 6.77036 29.7707 11.0874 29.7707 15.9996C29.7707 23.593 23.593 29.7703 15.9996 29.7703Z"
                  fill="#4C42FF"
                />
                <path
                  d="M15.9996 0C7.17758 0 0 7.17721 0 15.9996C0 24.8221 7.17721 31.9996 15.9996 31.9996C24.8224 31.9996 32 24.8224 32 15.9996C32 7.17758 24.8224 0 15.9996 0ZM15.9996 29.7703C8.40666 29.7703 2.22929 23.593 2.22929 15.9996C2.22929 8.56234 8.15698 2.48752 15.5352 2.24118V15.9996C15.5352 16.2096 15.676 16.3938 15.8789 16.4481C15.919 16.4589 15.9595 16.4641 15.9996 16.4641C16.1624 16.4641 16.3169 16.3786 16.4016 16.2326L23.3009 4.33226C27.1829 6.77036 29.7707 11.0874 29.7707 15.9996C29.7707 23.593 23.593 29.7703 15.9996 29.7703Z"
                  fill="white"
                />
              </svg>

              <p className="text-[21px] min-[768px]:text-[28.55px] min-[1600px]:text-[32.83px] font-bold leading-[115%]">
                {isAdmin && cardEditors[2]?.title ? (
                  <EditorContent editor={cardEditors[2].title} />
                ) : (
                  <span
                    dangerouslySetInnerHTML={{ __html: cards[2]?.title || "" }}
                  />
                )}
              </p>
            </div>
            <hr />
            <div>
              <p className="text-[11px] min-[768px]:text-[14.78px] min-[1600px]:text-[17px] font-semibold leading-[115%] tracking-[-0.3px]">
                {isAdmin && cardEditors[2]?.text ? (
                  <EditorContent editor={cardEditors[2].text} />
                ) : (
                  <span
                    dangerouslySetInnerHTML={{ __html: cards[2]?.text || "" }}
                  />
                )}
              </p>
            </div>
            <div className="z-10 rounded-[100px] h-[62px] w-[4px] bg-[#d2dbff] absolute top-1/2 -translate-y-1/2 -left-[2px]"></div>
            <div className="z-10 rounded-[100px] h-[62px] w-[4px] bg-[#d2dbff] absolute top-1/2 -translate-y-1/2 -right-[2px]"></div>
          </div>
        </CursorTooltip>
      </div>
      <CursorTooltip>
        <div
          className={`ml-[44px] relative flex flex-col gap-[6px] min-[768px]:gap-2 min-[1600px]:gap-[10px] bg-[#49BCFF] p-[16.86px] min-[768px]:p-[22px] min-[1600px]:p-[26px] rounded-[12.89px] w-[230px] min-[768px]:w-[313px] min-[1600px]:w-[360px] text-white transition-all duration-500 hover:scale-105 hover:shadow-lg ${
            cardStates[3]
              ? "opacity-100 translate-y-0 scale-100"
              : "opacity-0 translate-y-4 scale-95"
          }`}
        >
          {/* Градиентная тень */}
          <div className="w-[calc(100%-60px)] left-1/2 -translate-x-1/2 absolute inset-0 bg-[#49BCFF] blur-xl rounded-[17.57px] translate-y-2 opacity-60 -z-10"></div>
          <div className="flex items-center gap-[5.66px] pl-2">
            <svg
              width="21"
              height="21"
              viewBox="0 0 32 32"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M15.9996 0C7.17758 0 0 7.17721 0 15.9996C0 24.8221 7.17721 31.9996 15.9996 31.9996C24.8224 31.9996 32 24.8224 32 15.9996C32 7.17758 24.8224 0 15.9996 0ZM15.9996 29.7703C8.40666 29.7703 2.22929 23.593 2.22929 15.9996C2.22929 8.56234 8.15698 2.48752 15.5352 2.24118V15.9996C15.5352 16.2096 15.676 16.3938 15.8789 16.4481C15.919 16.4589 15.9595 16.4641 15.9996 16.4641C16.1624 16.4641 16.3169 16.3786 16.4016 16.2326L23.3009 4.33226C27.1829 6.77036 29.7707 11.0874 29.7707 15.9996C29.7707 23.593 23.593 29.7703 15.9996 29.7703Z"
                fill="#49BCFF"
              />
              <path
                d="M15.9996 0C7.17758 0 0 7.17721 0 15.9996C0 24.8221 7.17721 31.9996 15.9996 31.9996C24.8224 31.9996 32 24.8224 32 15.9996C32 7.17758 24.8224 0 15.9996 0ZM15.9996 29.7703C8.40666 29.7703 2.22929 23.593 2.22929 15.9996C2.22929 8.56234 8.15698 2.48752 15.5352 2.24118V15.9996C15.5352 16.2096 15.676 16.3938 15.8789 16.4481C15.919 16.4589 15.9595 16.4641 15.9996 16.4641C16.1624 16.4641 16.3169 16.3786 16.4016 16.2326L23.3009 4.33226C27.1829 6.77036 29.7707 11.0874 29.7707 15.9996C29.7707 23.593 23.593 29.7703 15.9996 29.7703Z"
                fill="white"
              />
            </svg>

            <p className="text-[21px] min-[768px]:text-[28.55px] min-[1600px]:text-[32.83px] font-bold leading-[115%]">
              {isAdmin && cardEditors[3]?.title ? (
                <EditorContent editor={cardEditors[3].title} />
              ) : (
                <span
                  dangerouslySetInnerHTML={{ __html: cards[3]?.title || "" }}
                />
              )}
            </p>
          </div>
          <hr />
          <div>
            <p className="text-[11px] min-[768px]:text-[14.78px] min-[1600px]:text-[17px] font-semibold leading-[115%] tracking-[-0.3px]">
              {isAdmin && cardEditors[3]?.text ? (
                <EditorContent editor={cardEditors[3].text} />
              ) : (
                <span
                  dangerouslySetInnerHTML={{ __html: cards[3]?.text || "" }}
                />
              )}
            </p>
          </div>
          <div className="z-10 rounded-[100px] h-[62px] w-[4px] bg-[#d2dbff] absolute top-1/2 -translate-y-1/2 -left-[2px]"></div>
          <div className="z-10 rounded-[100px] h-[62px] w-[4px] bg-[#d2dbff] absolute top-1/2 -translate-y-1/2 -right-[2px]"></div>
        </div>
      </CursorTooltip>
    </div>
  );
};
