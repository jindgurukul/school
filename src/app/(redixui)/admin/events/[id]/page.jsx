"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Flex, Spinner, Text } from "@radix-ui/themes";
import EventForm from "@/components/events/EventForm";
import eventServices from "@/lib/services/eventServices";
import { useAuth } from "@/context/AuthContext";

export default function Page() {
  // By id: two websites can have an event with the same slug
  const { id } = useParams();
  const { access_token } = useAuth();
  const [eventData, setEventData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!access_token) return;
    let active = true;
    eventServices.getAdminEvents({ id }, access_token).then((res) => {
      if (!active) return;
      const event = res.data?.data?.[0];
      if (res.success && event) setEventData(event);
      else setError(res.success ? "Event not found." : res.error);
    });
    return () => {
      active = false;
    };
  }, [id, access_token]);

  if (error) {
    return <Text as="p" color="red" align="center" mt="6">{error}</Text>;
  }
  if (!eventData) {
    return (
      <Flex justify="center" align="center" gap="2" py="6">
        <Spinner size="2" /> <Text color="gray">Loading event...</Text>
      </Flex>
    );
  }
  return <EventForm key={eventData.id} mode="edit" eventData={eventData} />;
}
