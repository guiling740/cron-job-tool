import { Inject, Injectable, Logger } from '@nestjs/common';
import { ChatOpenAI } from '@langchain/openai';
import {
  AIMessage,
  BaseMessage,
  HumanMessage,
  SystemMessage,
  ToolMessage,
} from '@langchain/core/messages';
import { Runnable } from '@langchain/core/runnables';

@Injectable()
export class JobAgentService {
  private readonly logger = new Logger(JobAgentService.name);
  private readonly modelWithTools: Runnable<BaseMessage[], AIMessage>;

  constructor(
    @Inject('CHAT_MODEL') model: ChatOpenAI,
    @Inject('QUERY_USER_TOOL') private readonly queryUserTool: any,
    @Inject('SEND_MAIL_TOOL') private readonly sendMailTool: any,
    @Inject('WEB_SEARCH_TOOL') private readonly webSearchTool: any,
    @Inject('DB_USERS_CRUD_TOOL') private readonly dbUsersCrudTool: any,
  ) {
    this.modelWithTools = model.bindTools([
      this.queryUserTool,
      this.sendMailTool,
      this.webSearchTool,
      this.dbUsersCrudTool,
    ]);
  }

  async runJob(instruction: string): Promise<string> {
    this.logger.log(`Executing job instruction: ${instruction}`);

    const messages: BaseMessage[] = [
      new SystemMessage(
        `你是一个任务执行助手。请执行用户指定的任务，可以使用以下工具：
        1. query_user: 查询用户信息
        2. send_mail: 发送电子邮件
        3. web_search: 搜索互联网
        4. db_users_crud: 数据库用户表操作
        
        请直接执行任务并返回结果。`,
      ),
      new HumanMessage(instruction),
    ];

    const maxIterations = 10;
    let iteration = 0;

    while (iteration < maxIterations) {
      iteration++;
      const aiMessage = await this.modelWithTools.invoke(messages);
      messages.push(aiMessage);

      const toolCalls = aiMessage.tool_calls ?? [];

      if (!toolCalls.length) {
        return aiMessage.content as string;
      }

      for (const toolCall of toolCalls) {
        const toolCallId = toolCall.id || '';
        const toolName = toolCall.name;

        let result: string;

        if (toolName === 'query_user') {
          result = await this.queryUserTool.invoke(
            toolCall.args as Record<string, unknown>,
          );
        } else if (toolName === 'send_mail') {
          result = await this.sendMailTool.invoke(
            toolCall.args as Record<string, unknown>,
          );
        } else if (toolName === 'web_search') {
          result = await this.webSearchTool.invoke(
            toolCall.args as Record<string, unknown>,
          );
        } else if (toolName === 'db_users_crud') {
          result = await this.dbUsersCrudTool.invoke(
            toolCall.args as Record<string, unknown>,
          );
        } else {
          result = `Unknown tool: ${toolName}`;
        }

        messages.push(
          new ToolMessage({
            tool_call_id: toolCallId,
            name: toolName,
            content: result,
          }),
        );
      }
    }

    return '任务执行达到最大迭代次数，可能未完成。';
  }
}
