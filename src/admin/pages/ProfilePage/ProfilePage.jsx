import React from "react";
import { UserDataForm } from "../../components/Profile/UserDataForm";

export const ProfilePage = () => {
  return (
    <div className="flex flex-col gap-5">
      <UserDataForm />
    </div>
  );
};
