// "Important persons" shown on the homepage.
// Photos are portraits in public/images/people. The principal's details come
// from site.js.
import { principal } from "./site";

export const keyPeople = [
  {
    id: "manager",
    role: "Manager",
    name: "Rakesh Vats",
    image: "/images/people/manager.webp",
    icon: "Landmark",
    lines: ["School administration and management"],
  },
  {
    id: "principal",
    role: principal.role,
    name: principal.name,
    image: principal.portrait,
    icon: "GraduationCap",
    lines: [principal.qualification, ...principal.experience.map((e) => `${e.value} ${e.label}`)],
    href: "/faculty#principal",
  },
  {
    id: "junior-wing",
    role: "Junior Wing Coordinator",
    name: "Deepika Jain",
    image: "/images/people/junior-wing.webp",
    icon: "School",
    lines: ["Care and learning of our youngest students"],
  },
];
