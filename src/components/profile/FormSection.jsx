import { Box, Grid, Text } from "@radix-ui/themes";

export const Section = ({ title, description, children }) => (
  <Grid columns={{ initial: "1", md: "1fr 3fr" }} gap="3">
    <Box>
      <Text as="div" size="2" weight="bold">{title}</Text>
      {description && <Text as="div" size="1" color="gray">{description}</Text>}
    </Box>
    <Grid columns={{ initial: "1", sm: "2", lg: "3" }} gap="3">{children}</Grid>
  </Grid>
);

export const Field = ({ label, hint, error, children }) => (
  <Box>
    <Text as="div" size="1" weight="medium" color="gray" mb="1">{label}</Text>
    {children}
    {(error || hint) && (
      <Text as="div" size="1" color={error ? "red" : "gray"} mt="1">{error || hint}</Text>
    )}
  </Box>
);

export const toDateInput = (value) => {
  const date = String(value || "").slice(0, 10);
  return date === "0000-00-00" ? "" : date;
};

export const PERSONAL_FIELDS = [
  { name: "phone", label: "Phone", type: "tel" },
  { name: "dob", label: "Date of birth", type: "date" },
  { name: "address", label: "Address" },
  { name: "city", label: "City" },
  { name: "district", label: "District" },
  { name: "state", label: "State" },
  { name: "country", label: "Country" },
];

const normalize = (field, value) =>
  field === "dob" ? toDateInput(value) : String(value ?? "").trim();

// { field: newValue } for the fields that differ; an emptied date becomes null
export const diffFields = (fields, next, original) =>
  Object.fromEntries(
    fields
      .map((f) => [f, normalize(f, next[f]), normalize(f, original[f])])
      .filter(([, a, b]) => a !== b)
      .map(([f, a]) => [f, f === "dob" && !a ? null : a]),
  );
