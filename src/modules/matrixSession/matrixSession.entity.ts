import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryColumn,
  UpdateDateColumn,
} from "typeorm";

// A single row (id = 1) holds the Tchap access token shared by every process.
@Entity()
export class MatrixSession {
  @PrimaryColumn()
  id: number;

  @Column()
  accessToken: string;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt: string;

  @UpdateDateColumn({ type: "timestamptz" })
  updatedAt: string;
}
