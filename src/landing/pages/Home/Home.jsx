import React, { useState, useEffect } from "react";
import { Hero } from "../../sections/Hero";
import { KeyFunctions } from "../../sections/KeyFunctions";
import { StepsAndRates } from "../../sections/StepsAndRates";
import { Questions } from "../../sections/Questions";
import axios from "axios";

export const Home = ({isAdmin}) => {
  return (
    <div className="overflow-x-hidden">
      <Hero isAdmin={isAdmin}/>
      <KeyFunctions isAdmin={isAdmin}/>
      <StepsAndRates isAdmin={isAdmin}/>
      <Questions isAdmin={isAdmin}/>
    </div>
  );
};
