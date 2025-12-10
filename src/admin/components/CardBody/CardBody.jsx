import { cn } from "../../utils/helpers";

export const CardBody = ({ children, className }) => {
  return (
    <div
      className={cn(
        "border border-[#E3E8F5] rounded-[16px] p-5 bg-white shadow-[0px_4px_14px_0px_#3F6BE826]",
        className
      )}
      id="profile-user-form"
    >
      {children}
    </div>
  );
};
