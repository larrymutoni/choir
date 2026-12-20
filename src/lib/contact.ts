export type ContactPerson = {
  name: string;
  role_label: string;
  phone: string;
  is_visible: boolean;
};

export type ContactData = {
  email: string;
  admin_address: string;
  rehearsal_address: string;
  accessibility_note: string;
  show_map: boolean;
  map_query: string;
  contact_people: ContactPerson[];
};

function parsePeople(value: string | undefined): ContactPerson[] {
  if (!value) {
    return [];
  }

  try {
    const people: unknown = JSON.parse(value);

    if (!Array.isArray(people)) {
      return [];
    }

    return people
      .filter((person) => person && typeof person.name === "string")
      .map((person) => ({
        name: person.name,
        role_label: typeof person.role_label === "string" ? person.role_label : "",
        phone: typeof person.phone === "string" ? person.phone : "",
        is_visible: person.is_visible !== false,
      }));
  } catch {
    return [];
  }
}

export function readContact(content: Record<string, string>): ContactData {
  return {
    email: content.contact_email ?? "",
    admin_address: content.contact_admin_address ?? "",
    rehearsal_address: content.contact_rehearsal_address ?? "",
    accessibility_note: content.contact_accessibility_note ?? "",
    show_map: content.contact_show_map !== "0",
    map_query: content.contact_map_query ?? "",
    contact_people: parsePeople(content.contact_people),
  };
}

export function contactToContentItems(contact: ContactData) {
  return [
    { key: "contact_email", value: contact.email },
    { key: "contact_admin_address", value: contact.admin_address },
    { key: "contact_rehearsal_address", value: contact.rehearsal_address },
    { key: "contact_accessibility_note", value: contact.accessibility_note },
    { key: "contact_show_map", value: contact.show_map ? "1" : "0" },
    { key: "contact_map_query", value: contact.map_query },
    {
      key: "contact_people",
      value: JSON.stringify(
        contact.contact_people.filter((person) => person.name.trim().length > 0),
      ),
    },
  ];
}
