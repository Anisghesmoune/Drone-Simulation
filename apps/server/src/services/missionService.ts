import { FIELD_COLUMNS, FIELD_ROWS, MQTT_TOPICS, createEvent, type Mission, type MissionCommand } from "@daas/shared";
import type { MqttPublisher } from "../mqtt/mqttPublisher.js";
import type { MissionRepository } from "../repositories/missionRepository.js";

export class MissionService {
  constructor(
    private readonly missions: MissionRepository,
    private readonly publisher: MqttPublisher
  ) {}

  async createMission(): Promise<Mission> {
    const mission: Mission = {
      id: `mission-${Date.now()}`,
      fieldColumns: FIELD_COLUMNS,
      fieldRows: FIELD_ROWS,
      status: "planned",
      createdAt: Date.now()
    };

    this.missions.create(mission);

    const command: MissionCommand = {
      missionId: mission.id,
      command: "START_MISSION",
      fieldColumns: mission.fieldColumns,
      fieldRows: mission.fieldRows,
      createdAt: Date.now()
    };

    const event = createEvent("MISSION_START", "Cloud", command, "normal", "MobileBase");
    await this.publisher.publish(MQTT_TOPICS.MISSION_COMMANDS, event, 1);
    this.missions.updateStatus(mission.id, "running");

    return { ...mission, status: "running", startedAt: Date.now() };
  }
}
