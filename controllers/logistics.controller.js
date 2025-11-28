import { CustomResponse } from "../utils/response.js";
import Joi from "joi";

const logisticsUpdateSchema = Joi.object({
  businessName: Joi.string().min(3),
  cacNumber: Joi.string(),
  address: Joi.object({
    street: Joi.string(),
    city: Joi.string(),
    state: Joi.string(),
    lga: Joi.string(),
  }),
  coverageStates: Joi.array().items(Joi.string()),
  baseRatePerKm: Joi.number(),
});

const onboard = (req, res) => {
  const response = new CustomResponse(res);
  return response.success(200, "Success");
};

const updateDetails = (req, res) => {
  const response = new CustomResponse(res);
  return response.success(200, "Success");
};

export { onboard };
