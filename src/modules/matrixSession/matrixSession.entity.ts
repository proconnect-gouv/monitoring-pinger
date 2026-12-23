import { Column, Entity, PrimaryColumn } from "typeorm";

// A single row (id = 1) holds the Tchap access token shared by every process.
@Entity()
export class MatrixSession {
  @PrimaryColumn()
  id: number;

  @Column()
  accessToken: string;

  @Column({ type: "timestamptz", default: () => "now()" })
  createdAt: string;
}
