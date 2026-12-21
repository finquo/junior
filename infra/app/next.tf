locals {
	env_json	= jsondecode(file("../../env.json"))

	next_env	= merge(
	{
		for k, v in local.env_json : k => tostring(v)
		if (
			try(tostring(v), null) != null
			# Lambda reserves its credential env keys and injects the execution
			# role's own credentials - setting these two fails CreateFunction.
			&& k != "AWS_ACCESS_KEY_ID"
			&& k != "AWS_SECRET_ACCESS_KEY"
		)
	},
		{
			NODE_ENV					= "production"
			DATABASE_URL				= data.aws_ssm_parameter.database_url.value
			DATABASE_URL_DIRECT			= data.aws_ssm_parameter.database_url.value
		}
	)
}

data "aws_ssm_parameter" "database_url" {
	name	= "/finquo-junior-${var.environment}/db/url"
}

resource "aws_cloudwatch_log_group" "next" {
	name			= "/aws/lambda/finquo-junior-next-${var.environment}"
	retention_in_days	= 14
}

resource "aws_iam_role" "next_lambda" {
	name	= "finquo-junior-next-lambda-${var.environment}"

	assume_role_policy	= jsonencode({
		Version		= "2012-10-17"
		Statement	= [
			{
				Effect		= "Allow"
				Principal	= {
					Service	= "lambda.amazonaws.com"
				}
				Action		= "sts:AssumeRole"
			}
		]
	})
}

resource "aws_iam_role_policy" "next_lambda_logs" {
	name	= "finquo-junior-next-lambda-logs-${var.environment}"
	role	= aws_iam_role.next_lambda.id

	policy	= jsonencode({
		Version		= "2012-10-17"
		Statement	= [
			{
				Effect		= "Allow"
				Action		= ["logs:CreateLogStream", "logs:PutLogEvents"]
				Resource	= "${aws_cloudwatch_log_group.next.arn}:*"
			}
		]
	})
}

resource "aws_iam_role_policy" "next_lambda_scheduler" {
	name	= "finquo-junior-next-lambda-scheduler-${var.environment}"
	role	= aws_iam_role.next_lambda.id

	policy	= jsonencode({
		Version	= "2012-10-17"
		Statement	= [
			{
				Effect	= "Allow"
				Action	= [
					"scheduler:CreateSchedule",
					"scheduler:DeleteSchedule",
					"scheduler:UpdateSchedule",
					"scheduler:GetSchedule",
				]
				Resource	= "arn:aws:scheduler:ap-south-1:${local.env_json.AWS_ACCOUNT_ID}:schedule/default/slot-reminder-*"
			},
			{
				Effect	= "Allow"
				Action	= ["scheduler:ListSchedules"]
				Resource	= "*"
			},
			{
				Effect	= "Allow"
				Action	= "iam:PassRole"
				Resource	= aws_iam_role.event_scheduler.arn
			}
		]
	})
}

resource "aws_iam_role_policy" "next_lambda_event" {
	name	= "finquo-junior-next-lambda-event-${var.environment}"
	role	= aws_iam_role.next_lambda.id

	policy	= jsonencode({
		Version	= "2012-10-17"
		Statement	= [
			{
				Effect		= "Allow"
				Action		= ["lambda:InvokeFunction"]
				Resource	= aws_lambda_function.event.arn
			}
		]
	})
}

resource "aws_iam_role_policy" "next_lambda_monitoring" {
	name	= "finquo-junior-next-lambda-monitoring-${var.environment}"
	role	= aws_iam_role.next_lambda.id

	policy	= jsonencode({
		Version	= "2012-10-17"
		Statement	= [
			{
				Effect		= "Allow"
				Action		= [
					"logs:FilterLogEvents",
					"logs:DescribeLogStreams",
					"logs:StartQuery",
					"logs:GetQueryResults",
				]
				Resource	= [
					"${aws_cloudwatch_log_group.next.arn}:*",
					"${aws_cloudwatch_log_group.event.arn}:*",
				]
			},
			{
				Effect		= "Allow"
				Action		= ["cloudwatch:GetMetricData", "cloudfront:ListDistributions"]
				Resource	= "*"
			}
		]
	})
}

resource "aws_lambda_function" "next" {
	function_name		= "finquo-junior-next-${var.environment}"
	role			= aws_iam_role.next_lambda.arn

	filename		= "../../build.zip"
	source_code_hash	= filebase64sha256("../../build.zip")

	runtime			= "nodejs22.x"
	handler			= "index.handler"
	architectures		= ["x86_64"]

	memory_size		= 1024
	timeout			= 30

	environment {
		variables	= local.next_env
	}

	depends_on		= [aws_cloudwatch_log_group.next]
}

resource "aws_lambda_function_url" "next" {
	function_name		= aws_lambda_function.next.function_name
	authorization_type	= "NONE"
	invoke_mode		= "BUFFERED"
}

output "next_function_url" {
	value = aws_lambda_function_url.next.function_url
}

output "next_function_name" {
	value = aws_lambda_function.next.function_name
}

output "next_log_group_name" {
	value = aws_cloudwatch_log_group.next.name
}
